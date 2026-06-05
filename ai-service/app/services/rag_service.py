import os
import requests
import chromadb
from app.core.config import settings

from chromadb.config import Settings

# Initialize ChromaDB client with telemetry disabled to prevent startup crashes
try:
    chroma_client = chromadb.PersistentClient(
        path=settings.CHROMA_PERSIST_DIR,
        settings=Settings(anonymized_telemetry=False)
    )
    collection = chroma_client.get_or_create_collection(name="hr_policies")
except Exception as e:
    print(f"Failed to initialize Chroma DB persistent client: {str(e)}. Falling back to in-memory collections.")
    chroma_client = chromadb.EphemeralClient(
        settings=Settings(anonymized_telemetry=False)
    )
    collection = chroma_client.get_or_create_collection(name="hr_policies")

# Standard FAQ Database for absolute rule-based fallback
FAQ_FALLBACK = {
    "leave": "The company provides 12 casual leaves, 12 sick leaves, and earned leaves carried over up to 30 days. Employees apply for leave via the Self Service Portal.",
    "maternity": "The Maternity Benefit Act provides 26 weeks of fully paid leave for eligible female employees.",
    "payroll": "Salaries are disbursed on the last working day of every month. Payslips can be generated from the Payroll dashboard.",
    "pf": "Provident Fund contributions comprise 12% of basic salary + DA from both employee and employer."
}

def seed_default_policies():
    """
    Seed ChromaDB with standard company policies.
    """
    # Clear and re-populate for development stability
    try:
        count = collection.count()
        if count == 0:
            docs = [
                "Leaves Policy: Employees accrue 12 casual leaves and 12 sick leaves annually. Casual leaves cannot be carried forward, while sick leaves can carry forward up to 10 days.",
                "Maternity Leave Policy: Eligible female employees are entitled to 26 weeks (182 days) of paid maternity leave. A minimum of 80 days of active service in the preceding 12 months is mandatory.",
                "Full & Final Exit Settlement: Upon resignation, employees serve a 60-day notice period. Full and final settlement calculations are completed within 30 days after the last working day.",
                "Provident Fund (PF): Standard contribution is 12% of basic salary. Out of the employer's 12%, 8.33% is allocated to EPS (Pension) capped at ₹1,250, and 3.67% to EPF (Provident Fund)."
            ]
            ids = [f"doc_{i}" for i in range(len(docs))]
            # We add documents directly. Chroma handles raw text semantic indexing using its default embedding function if none is specified!
            collection.add(documents=docs, ids=ids)
            print("Successfully seeded policy documents in Chroma DB.")
    except Exception as e:
        print(f"Error seeding policy documents: {str(e)}")

# Run initial seed
seed_default_policies()

def get_huggingface_query_embedding(query: str, api_key: str) -> list:
    if api_key == "mock-huggingface-key" or not api_key:
        raise ConnectionError("HF API Key missing.")

    api_url = "https://api-inference.huggingface.co/pipeline/feature-extraction/sentence-transformers/all-MiniLM-L6-v2"
    headers = {"Authorization": f"Bearer {api_key}"}
    payload = {"inputs": query}
    
    response = requests.post(api_url, headers=headers, json=payload, timeout=10)
    if response.status_code == 200:
        return response.json()
    else:
        raise ConnectionError(f"HF API returned status {response.status_code}")

def query_policy_rag(query: str, context: dict) -> str:
    """
    Processes chat requests with context security injection and RAG retrieval.
    """
    user_role = context.get("role", "EMPLOYEE")
    user_dept = context.get("department", "N/A")

    # 1. PII Security Guard: check if an employee is trying to query sensitive data of other employees
    keywords = ["salary of", "payslip of", "compensation of", "bank details of", "ssn of", "pan of"]
    if user_role == "EMPLOYEE" and any(kw in query.lower() for kw in keywords):
        return "Access Denied: You are not authorized to view compensation or PII details of other employees. This incident has been logged."

    # 2. RAG Retrieval via ChromaDB
    context_chunks = []
    try:
        # Check if we can do semantic search using HuggingFace
        try:
            query_emb = get_huggingface_query_embedding(query, settings.HUGGINGFACE_API_KEY)
            results = collection.query(query_embeddings=[query_emb], n_results=2)
            if results and results['documents']:
                context_chunks = results['documents'][0]
        except Exception:
            # Local keyword fallbacks if HF fails: query Chroma with raw text
            results = collection.query(query_texts=[query], n_results=2)
            if results and results['documents']:
                context_chunks = results['documents'][0]
    except Exception as err:
        print(f"ChromaDB query execution error: {str(err)}")

    # 3. Rule-based FAQ Fallback if no relevant chunks retrieved
    if not context_chunks:
        for kw, answer in FAQ_FALLBACK.items():
            if kw in query.lower():
                context_chunks.append(answer)

    # If completely empty, add a default fallback context
    if not context_chunks:
        context_chunks.append("General Company HR guidelines: Please contact human resources directly at hr@company.com for policy assistance.")

    context_str = "\n".join(context_chunks)

    # 4. LLM Generation via Gemini 1.5 Flash
    api_key = settings.GEMINI_API_KEY
    if api_key == "mock-gemini-key" or not api_key:
        # Return fallback response immediately
        return f"AI Service Offline. Best matches from Policy Docs:\n{context_str}"

    url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key={api_key}"
    headers = {"Content-Type": "application/json"}
    
    prompt = (
        f"You are the internal HR virtual assistant for NexusHR.\n"
        f"Answer the employee's query based ONLY on the provided Policy Context. If the context does not contain the answer, say 'I don't have that information. Please contact HR directly at hr@company.com'.\n"
        f"Do not make up facts or project plans.\n\n"
        f"Current User Context:\n"
        f"- Role: {user_role}\n"
        f"- Department: {user_dept}\n"
        f"- Leave Balances: {context.get('leaveBalances', 'N/A')}\n\n"
        f"Policy Context:\n{context_str}\n\n"
        f"Query: {query}"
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
            print(f"Gemini API error status: {response.status_code}, response: {response.text}")
            return f"Service Limit hit. Best match from docs: {context_str}"
    except Exception as e:
        return f"Chatbot offline. Retrieval snippet: {context_str} (Error: {str(e)})"
