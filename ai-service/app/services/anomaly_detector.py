import numpy as np
from sklearn.ensemble import IsolationForest

def detect_attendance_anomalies(attendance_logs: list) -> list:
    """
    Analyzes list of attendance details using Isolation Forest to isolate anomalies.
    Input structure per log: { employeeId: str, clockInHour: float (e.g. 9.5 for 09:30), lateCount: int, mondayFridayLeavesCount: int }
    """
    if len(attendance_logs) < 5:
        # Cold start / too few samples: fall back to a standard deviation heuristic check
        anomalies = []
        for log in attendance_logs:
            reasons = []
            if log.get('clockInHour', 9.0) > 11.5:
                reasons.append("Late arrival (after 11:30 AM)")
            if log.get('mondayFridayLeavesCount', 0) > 3:
                reasons.append("Unusual Monday/Friday leave clustering")
            
            if reasons:
                anomalies.append({
                    "employeeId": log["employeeId"],
                    "isAnomaly": True,
                    "score": 0.8,
                    "reasons": reasons
                })
        return anomalies

    # Prepare features: [clockInHour, lateCount, mondayFridayLeaves]
    features = []
    emp_ids = []
    for log in attendance_logs:
        features.append([
            log.get('clockInHour', 9.0),
            log.get('lateCount', 0),
            log.get('mondayFridayLeavesCount', 0)
        ])
        emp_ids.append(log['employeeId'])

    X = np.array(features)

    # Train Isolation Forest on features
    # contamination = expected proportion of anomalies (e.g. 15%)
    clf = IsolationForest(contamination=0.15, random_state=42)
    predictions = clf.fit_predict(X) # Returns 1 for inliers, -1 for outliers/anomalies
    scores = clf.decision_function(X) # Lower values represent more anomalous

    anomalies = []
    for idx, pred in enumerate(predictions):
        emp_id = emp_ids[idx]
        is_anomaly = (pred == -1)
        raw_score = float(scores[idx])

        reasons = []
        if is_anomaly:
            # Attribute reason based on feature thresholds
            feat = X[idx]
            if feat[0] > 10.5:
                reasons.append(f"Late arrival clock-in time: {feat[0]}h average")
            if feat[1] > 5:
                reasons.append(f"High recurring late logs: {int(feat[1])} times")
            if feat[2] > 3:
                reasons.append(f"Frequent Monday/Friday leave clusters: {int(feat[2])} leaves")
            if not reasons:
                reasons.append("Unusual statistical outlier in attendance metrics")

            anomalies.append({
                "employeeId": emp_id,
                "isAnomaly": True,
                "score": round((1.0 - (raw_score + 0.5)) * 100) / 100, # Normalize to 0-1 range
                "reasons": reasons
            })

    return anomalies

def calculate_burnout_risk(working_hours_logs: list) -> list:
    """
    Evaluates average daily working hours and overtime records to compute burnout risk.
    Input structure per log: { employeeId: str, avgDailyHours: float, overtimeHours: float }
    """
    risks = []
    for log in working_hours_logs:
        emp_id = log["employeeId"]
        avg_hours = log.get("avgDailyHours", 8.0)
        overtime = log.get("overtimeHours", 0.0)

        # Heuristic risk calculation
        risk_score = 0.0
        factors = []

        if avg_hours > 10.5:
            risk_score += 0.5
            factors.append("Extended daily shifts (>10.5 hours)")
        elif avg_hours > 9.5:
            risk_score += 0.25
            factors.append("Slightly long daily shifts (>9.5 hours)")

        if overtime > 40:
            risk_score += 0.5
            factors.append("Severe monthly overtime (>40 hours)")
        elif overtime > 20:
            risk_score += 0.25
            factors.append("Moderate monthly overtime (>20 hours)")

        risk_level = "LOW"
        if risk_score >= 0.75:
            risk_level = "HIGH"
        elif risk_score >= 0.3:
            risk_level = "MEDIUM"

        risks.append({
            "employeeId": emp_id,
            "riskLevel": risk_level,
            "score": min(1.0, risk_score),
            "factors": factors if factors else ["Healthy shift metrics"]
        })

    return risks
