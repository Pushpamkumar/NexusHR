import re
import requests
from app.core.config import settings

# Local Regex Heuristics to check for common bias proxies
BIAS_DICTIONARY = {
    r"\bbossy\b": "Potential gender bias. Consider substituting with 'assertive' or focus on specific leadership actions.",
    r"\baggressive\b": "Potential gender/race proxy. Verify if feedback relates to measurable communication goals.",
    r"\bemotional\b": "Vague/subjective term. Swap with a description of performance behaviors under stress.",
    r"\bdocile\b": "Potential gender bias. Focus instead on collaboration indexes or communication styles.",
    r"\b(he's|she's)\s+(okay|fine|nice)\b": "Vague performance description. Highlight concrete projects, achievements, or shortcomings."
}

def analyze_performance_review(review_text: str, rating: float, okr_completion_rate: float) -> dict:
    """
    Checks manager performance reviews for bias patterns, vague phrasing, and rating calibration.
    """
    local_findings = []
    
    # 1. Match local bias heuristics
    for pattern, warning in BIAS_DICTIONARY.items():
        if re.search(pattern, review_text, re.IGNORECASE):
            local_findings.append(warning)

    # 2. Calibration Audit: flag if OKR completion is low but rating is high (leniency bias)
    calibration_alerts = []
    if okr_completion_rate < 40 and rating >= 4.0:
        calibration_alerts.append("Rating anomaly: OKR completion is low (below 40%) but review rating is high (4.0/5.0 or above). Potential leniency bias.")
    elif okr_completion_rate > 90 and rating <= 2.5:
        calibration_alerts.append("Rating anomaly: OKR completion is excellent (above 90%) but rating is low (2.5/5.0 or below). Potential severity bias.")

    # 3. LLM written evaluation via Gemini 1.5 Flash
    api_key = settings.GEMINI_API_KEY
    suggested_rewrite = ""

    if api_key != "mock-gemini-key" and api_key:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key={api_key}"
        headers = {"Content-Type": "application/json"}
        prompt = (
            f"Review this manager's written feedback for an employee.\n"
            f"Identify vague language, subjective bias, or gendered tropes. Suggest a specific, measurable rewrite (max 3 sentences).\n\n"
            f"Written Feedback:\n\"{review_text}\""
        )
        try:
            res = requests.post(url, headers=headers, json={"contents": [{"parts": [{"text": prompt}]}]}, timeout=5)
            if res.status_code == 200:
                suggested_rewrite = res.json()['candidates'][0]['content']['parts'][0]['text'].strip()
        except Exception:
            pass

    if not suggested_rewrite:
        # Simple rule-based rewrite recommendation if Gemini is offline
        suggested_rewrite = "Rewrite written feedback to incorporate measurable metrics. Replace subjective words ('nice', 'okay') with specific accomplishments (e.g. 'delivered XYZ project on time')."

    return {
        "biasDetected": len(local_findings) > 0,
        "biasWarnings": local_findings,
        "calibrationAlerts": calibration_alerts,
        "suggestedRewrite": suggested_rewrite
    }
