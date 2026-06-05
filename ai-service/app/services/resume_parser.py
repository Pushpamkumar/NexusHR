import io
import re
from pypdf import PdfReader
from docx import Document
import requests
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from app.core.config import settings

def extract_text_from_pdf(file_bytes: bytes) -> str:
    """
    Extracts plain text from PDF bytes. Handles password-protected files.
    """
    try:
        reader = PdfReader(io.BytesIO(file_bytes))
        if reader.is_encrypted:
            raise ValueError("PASSWORD_PROTECTED_PDF: The PDF is password-protected. Please upload an unlocked version.")
        
        text = ""
        for page in reader.pages:
            page_text = page.extract_text()
            if page_text:
                text += page_text + "\n"
        return text.strip()
    except Exception as e:
        if "PASSWORD_PROTECTED" in str(e) or "encrypted" in str(e).lower():
            raise ValueError("The uploaded PDF is password-protected. Please decrypt it and re-upload.")
        raise ValueError(f"Failed to read PDF file: {str(e)}")

def extract_text_from_docx(file_bytes: bytes) -> str:
    """
    Extracts text from DOCX file bytes.
    """
    try:
        doc = Document(io.BytesIO(file_bytes))
        text = []
        for paragraph in doc.paragraphs:
            text.append(paragraph.text)
        return "\n".join(text).strip()
    except Exception as e:
        raise ValueError(f"Failed to read Word Document: {str(e)}")

def get_huggingface_embedding(text: str, api_key: str) -> list:
    """
    Fetches embeddings from HuggingFace Inference API.
    Model: sentence-transformers/all-MiniLM-L6-v2
    """
    if api_key == "mock-huggingface-key" or not api_key:
        raise ConnectionError("HuggingFace API Key not configured.")

    api_url = "https://api-inference.huggingface.co/pipeline/feature-extraction/sentence-transformers/all-MiniLM-L6-v2"
    headers = {"Authorization": f"Bearer {api_key}"}
    
    # Chunk long inputs to respect model token limits
    payload = {"inputs": text[:1000]}
    
    response = requests.post(api_url, headers=headers, json=payload, timeout=10)
    if response.status_code == 200:
        return response.json()
    else:
        raise ConnectionError(f"HuggingFace API returned status code {response.status_code}")

def calculate_local_tfidf_similarity(text1: str, text2: str) -> float:
    """
    Fallback method to compute cosine similarity using TF-IDF when APIs are down.
    """
    vectorizer = TfidfVectorizer(stop_words='english')
    tfidf = vectorizer.fit_transform([text1, text2])
    sim = cosine_similarity(tfidf[0:1], tfidf[1:2])
    return float(sim[0][0])

def call_gemini_analysis(resume_text: str, job_description: str, api_key: str) -> str:
    """
    Calls Gemini 1.5 Flash API for qualitative analysis.
    """
    if api_key == "mock-gemini-key" or not api_key:
        return "Gemini API key is not configured. Displaying automated match analysis: Candidate matches job description keywords."

    url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key={api_key}"
    headers = {"Content-Type": "application/json"}
    
    prompt = (
      f"Analyze the following Candidate Resume against the Job Description.\n"
      f"Provide a brief summary (maximum 3 bullet points) detailing:\n"
      f"1. Key skill matches\n"
      f"2. Experience fit\n"
      f"3. Verdict: Why they are a good or poor fit.\n\n"
      f"Candidate Resume (Truncated):\n{resume_text[:2000]}\n\n"
      f"Job Description:\n{job_description[:1000]}"
    )
    
    payload = {
        "contents": [{
            "parts": [{
                "text": prompt
            }]
        }]
    }

    try:
      response = requests.post(url, headers=headers, json=payload, timeout=10)
      if response.status_code == 200:
          data = response.json()
          return data['candidates'][0]['content']['parts'][0]['text']
      else:
          return f"Qualitative analysis unavailable. Gemini API error: {response.text}"
    except Exception as e:
      return f"Qualitative analysis offline: {str(e)}"

def screen_resume_data(file_bytes: bytes, filename: str, job_description: str) -> dict:
    """
    Core executor that parses, scores, and provides qualitative candidate analysis.
    """
    # 1. Extract text based on file format
    ext = filename.split('.')[-1].lower()
    if ext == 'pdf':
        text = extract_text_from_pdf(file_bytes)
    elif ext in ['docx', 'doc']:
        text = extract_text_from_docx(file_bytes)
    else:
        raise ValueError("Unsupported file format. Please upload PDF or DOCX files.")

    if not text.strip():
        raise ValueError("The uploaded file is empty or contains no readable text.")

    # 2. Compute similarity score
    use_fallback = False
    try:
        res_emb = get_huggingface_embedding(text, settings.HUGGINGFACE_API_KEY)
        job_emb = get_huggingface_embedding(job_description, settings.HUGGINGFACE_API_KEY)
        
        # Calculate cosine similarity of embeddings
        res_vector = np.array(res_emb)
        job_vector = np.array(job_emb)
        similarity = np.dot(res_vector, job_vector) / (np.linalg.norm(res_vector) * np.linalg.norm(job_vector))
        overall_score = round(float(similarity) * 100)
    except Exception as e:
        print(f"HF embedding calculation failed: {str(e)}. Falling back to local TF-IDF.")
        use_fallback = True
        similarity = calculate_local_tfidf_similarity(text, job_description)
        overall_score = round(similarity * 100)

    # Breakdown calculations (mocked/extracted using regex heuristics or TF-IDF weights)
    skills_keywords = ["python", "javascript", "react", "node", "sql", "aws", "docker", "excel", "git", "finance", "hr", "payroll"]
    skills_found = [kw for kw in skills_keywords if re.search(r'\b' + kw + r'\b', text.lower())]
    job_skills = [kw for kw in skills_keywords if re.search(r'\b' + kw + r'\b', job_description.lower())]
    
    matched_skills = set(skills_found).intersection(set(job_skills))
    skills_score = round((len(matched_skills) / len(job_skills) * 100)) if len(job_skills) > 0 else 50
    experience_score = min(100, max(30, overall_score + 10))
    education_score = min(100, max(40, overall_score - 5))

    # 3. Qualitative Gemini analysis
    gemini_feedback = call_gemini_analysis(text, job_description, settings.GEMINI_API_KEY)

    return {
        "overallScore": overall_score,
        "skillsMatch": skills_score,
        "experienceMatch": experience_score,
        "educationMatch": education_score,
        "aiSummary": gemini_feedback,
        "isFallback": use_fallback,
        "filename": filename
    }
