from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Dict, Optional
import uvicorn
import os

from app.core.config import settings
from app.services.resume_parser import screen_resume_data
from app.services.rag_service import query_policy_rag
from app.services.anomaly_detector import detect_attendance_anomalies, calculate_burnout_risk
from app.services.attrition_predictor import predict_employee_attrition
from app.services.review_assistant import analyze_performance_review

app = FastAPI( # Reverted reload trigger
    title="NexusHR AI microservice",
    description="Python FastAPI backend powering predictive analytics, resume parsing, and RAG policy search",
    version="1.0.0"
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # Whitelisted internally
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Pydantic Schemas for validation
class ChatRequest(BaseModel):
    message: str
    context: Dict

class AttritionRequest(BaseModel):
    employeeId: str
    tenureMonths: Optional[float] = 12.0
    salaryGrowthPct: Optional[float] = 5.0
    leavesTaken: Optional[int] = 10
    performanceScore: Optional[int] = 3
    promotionsCount: Optional[int] = 0
    managerChangesCount: Optional[int] = 1

class AttendanceLog(BaseModel):
    employeeId: str
    clockInHour: float
    lateCount: int
    mondayFridayLeavesCount: int

class BurnoutLog(BaseModel):
    employeeId: str
    avgDailyHours: float
    overtimeHours: float

class ReviewRequest(BaseModel):
    reviewText: str
    rating: float
    okrCompletionRate: float

# Routes
@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": "ai-service",
        "geminiConfigured": settings.GEMINI_API_KEY != "mock-gemini-key",
        "huggingfaceConfigured": settings.HUGGINGFACE_API_KEY != "mock-huggingface-key"
    }

@app.post("/ai/screen-resume")
async def screen_resume(
    file: UploadFile = File(...),
    job_description: str = Form(...)
):
    try:
        file_bytes = await file.read()
        result = screen_resume_data(file_bytes, file.filename, job_description)
        return result
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.post("/ai/chatbot")
def chatbot_endpoint(payload: ChatRequest):
    try:
        reply = query_policy_rag(payload.message, payload.context)
        return {"response": reply}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Chatbot failed: {str(e)}")

@app.post("/ai/attrition")
def attrition_endpoint(payload: AttritionRequest):
    try:
        # Convert Pydantic model to raw dictionary for predicting
        features = payload.model_dump()
        result = predict_employee_attrition(features)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Prediction execution failed: {str(e)}")

@app.post("/ai/anomalies")
def anomalies_endpoint(logs: List[AttendanceLog]):
    try:
        # Transform Pydantic models to dict
        logs_dict = [log.model_dump() for log in logs]
        anomalies = detect_attendance_anomalies(logs_dict)
        return anomalies
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Anomaly check failed: {str(e)}")

@app.post("/ai/burnout")
def burnout_endpoint(logs: List[BurnoutLog]):
    try:
        logs_dict = [log.model_dump() for log in logs]
        burnout = calculate_burnout_risk(logs_dict)
        return burnout
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Burnout evaluation failed: {str(e)}")

@app.post("/ai/review-assistant")
def review_assistant_endpoint(payload: ReviewRequest):
    try:
        result = analyze_performance_review(
            payload.reviewText,
            payload.rating,
            payload.okrCompletionRate
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Written evaluation helper failed: {str(e)}")

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 8000))
    uvicorn.run("app.main:app", host="0.0.0.0", port=port, reload=True)
