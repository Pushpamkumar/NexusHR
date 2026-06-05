import numpy as np
from sklearn.ensemble import RandomForestClassifier
from app.core.config import settings
import requests

# Pre-train a simple Random Forest model on synthetic HR data to serve predictions.
# Features: [ tenure_months, salary_growth_pct, leaves_taken, performance_score (1-5), promotions, manager_changes ]
def bootstrap_attrition_model():
    # Synthetic dataset
    # Label: 0 = Retained, 1 = Left
    X_train = np.array([
        # Retained employees
        [24, 15.0, 10, 4, 1, 1],
        [36, 12.0, 8,  3, 1, 1],
        [12, 10.0, 5,  4, 0, 0],
        [60, 20.0, 15, 5, 2, 2],
        [48, 8.0,  12, 3, 1, 1],
        
        # Left employees (outliers / dissatisfied)
        [18, 2.0,  25, 2, 0, 3],
        [14, 0.0,  20, 1, 0, 2],
        [9,  5.0,  18, 3, 0, 2],
        [30, 4.0,  30, 2, 0, 4],
        [22, 3.0,  22, 2, 0, 3],
    ])
    y_train = np.array([0, 0, 0, 0, 0, 1, 1, 1, 1, 1])

    clf = RandomForestClassifier(n_estimators=10, random_state=42)
    clf.fit(X_train, y_train)
    return clf

# Instance holder
try:
    attrition_model = bootstrap_attrition_model()
except Exception as e:
    print(f"Failed to bootstrap attrition classification model: {str(e)}")
    attrition_model = None

def predict_employee_attrition(employee_features: dict) -> dict:
    """
    Predicts employee attrition risk.
    Features input: { tenureMonths: float, salaryGrowthPct: float, leavesTaken: int, performanceScore: int, promotionsCount: int, managerChangesCount: int }
    """
    # Features vector assembly
    tenure = employee_features.get("tenureMonths", 12.0)
    salary_growth = employee_features.get("salaryGrowthPct", 5.0)
    leaves = employee_features.get("leavesTaken", 10)
    perf = employee_features.get("performanceScore", 3)
    promos = employee_features.get("promotionsCount", 0)
    mgr_changes = employee_features.get("managerChangesCount", 1)

    X_test = np.array([[tenure, salary_growth, leaves, perf, promos, mgr_changes]])

    # 1. Fallback heuristic if model failed to compile
    if attrition_model is None:
        # Heuristic calculations
        probability = 0.15
        if salary_growth < 3.0: probability += 0.25
        if perf < 3: probability += 0.2
        if leaves > 20: probability += 0.15
        if mgr_changes > 2: probability += 0.15
        
        risk_level = "LOW"
        if probability >= 0.6: risk_level = "HIGH"
        elif probability >= 0.35: risk_level = "MEDIUM"

        return {
            "riskLevel": risk_level,
            "probability": round(probability * 100) / 100,
            "factors": ["Heuristic check: Low salary growth / high manager changes", "No ML model loaded"]
        }

    # 2. Classifier Prediction
    prob_left = float(attrition_model.predict_proba(X_test)[0][1])
    
    risk_level = "LOW"
    if prob_left >= 0.6:
        risk_level = "HIGH"
    elif prob_left >= 0.35:
        risk_level = "MEDIUM"

    # Explainability: Deduce top risk factors contributing to score
    factors = []
    if salary_growth < 5.0:
        factors.append(f"Low salary increment index: {salary_growth}% growth")
    if perf < 3:
        factors.append(f"Recent low rating score: {perf}/5")
    if mgr_changes >= 2:
        factors.append(f"High supervisor volatility: {mgr_changes} manager changes")
    if leaves > 15:
        factors.append(f"Frequent absences: {leaves} leave days")

    if not factors:
        factors.append("Tenure progress and compensation metrics fall in healthy cohorts.")

    # 3. Enhance with Gemini qualitative context if key is active
    api_key = settings.GEMINI_API_KEY
    if api_key != "mock-gemini-key" and api_key and prob_left > 0.4:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key={api_key}"
        headers = {"Content-Type": "application/json"}
        prompt = (
            f"Analyze this employee's risk parameters: Attrition risk score predicted by ML model is {round(prob_left*100)}%.\n"
            f"Parameters: Tenure: {tenure} months, Salary Growth: {salary_growth}%, Leaves: {leaves}, Performance: {perf}/5, Manager Changes: {mgr_changes}.\n"
            f"Suggest 2 key retention actions for HR. Keep it short (max 2 lines)."
        )
        try:
            res = requests.post(url, headers=headers, json={"contents": [{"parts": [{"text": prompt}]}]}, timeout=5)
            if res.status_code == 200:
                actions = res.json()['candidates'][0]['content']['parts'][0]['text'].strip()
                factors.append(f"AI Suggested Retention Action: {actions}")
        except Exception:
            pass

    return {
        "riskLevel": risk_level,
        "probability": round(prob_left * 100) / 100,
        "factors": factors[:3]
    }
