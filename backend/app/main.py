from fastapi import FastAPI, Depends, HTTPException, UploadFile, File, Form, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session
import os
import json
import uuid
from datetime import datetime
from typing import List

from app.config import settings
from app.database import engine, Base, get_db
from app.models import JobApplication
from app import schemas
from app.services.pdf_service import extract_text_from_pdf, generate_resume_pdf
from app.services.gemini_service import gemini_service

# Create database tables
Base.metadata.create_all(bind=engine)

app = FastAPI(title=settings.PROJECT_NAME)

# CORS middleware to allow requests from the React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # For development. Restrict in production.
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount uploads directory for optional static access
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

@app.post("/api/tailor", status_code=status.HTTP_200_OK)
async def tailor_resume_endpoint(
    file: UploadFile = File(...),
    company_name: str = Form(...),
    job_title: str = Form(...),
    job_description: str = Form(...)
):
    """
    Step 1: Upload base PDF resume, parse its text, 
    and ask Gemini to tailor it to the job description.
    """
    if not file.filename.endswith(".pdf"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, 
            detail="Only PDF files are supported."
        )

    # 1. Save uploaded base resume with unique name
    unique_filename = f"{uuid.uuid4()}_{file.filename}"
    base_resume_path = os.path.join(settings.BASE_RESUMES_DIR, unique_filename)
    
    try:
        with open(base_resume_path, "wb") as buffer:
            content = await file.read()
            buffer.write(content)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to save file: {str(e)}"
        )

    # 2. Extract text from base resume
    try:
        extracted_text = extract_text_from_pdf(base_resume_path)
    except Exception as e:
        # Clean up the file if parsing fails
        if os.path.exists(base_resume_path):
            os.remove(base_resume_path)
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Failed to parse PDF content: {str(e)}"
        )

    # 3. Request Gemini API to tailor the resume
    try:
        tailored_json = gemini_service.tailor_resume(extracted_text, job_description)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Gemini API tailoring failed: {str(e)}"
        )

    # Return the tailored JSON structure + temp file path to base resume
    return {
        "company_name": company_name,
        "job_title": job_title,
        "job_description": job_description,
        "base_resume_path": base_resume_path,
        "tailored_resume": tailored_json
    }

@app.post("/api/applications", response_model=schemas.JobApplicationResponse, status_code=status.HTTP_201_CREATED)
async def create_application(
    company_name: str = Form(...),
    job_title: str = Form(...),
    job_description: str = Form(...),
    base_resume_path: str = Form(...),
    tailored_resume_json: str = Form(...),
    status_str: str = Form("Applied"),
    db: Session = Depends(get_db)
):
    """
    Step 2: Save the application. Compiles the tailored resume JSON into a final PDF
    and writes the entry to the SQLite database.
    """
    # 1. Parse JSON tailored resume
    try:
        resume_data = json.loads(tailored_resume_json)
    except json.JSONDecodeError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid JSON structure provided for tailored_resume_json."
        )

    # 2. Generate a unique name for the tailored PDF and compile it
    unique_filename = f"{uuid.uuid4()}_tailored_resume.pdf"
    tailored_resume_path = os.path.join(settings.TAILORED_RESUMES_DIR, unique_filename)

    try:
        success = generate_resume_pdf(resume_data, tailored_resume_path)
        if not success:
            raise Exception("PDF compilation error from template.")
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to compile tailored PDF: {str(e)}"
        )

    # 3. Create database entry
    db_application = JobApplication(
        company_name=company_name,
        job_title=job_title,
        job_description=job_description,
        base_resume_path=base_resume_path,
        tailored_resume_json=tailored_resume_json,
        tailored_resume_path=tailored_resume_path,
        status=status_str,
        date_applied=datetime.utcnow()
    )
    
    db.add(db_application)
    db.commit()
    db.refresh(db_application)
    
    return db_application

@app.get("/api/applications", response_model=List[schemas.JobApplicationResponse])
def get_applications(db: Session = Depends(get_db)):
    """Fetch all job application records sorted by date_applied descending."""
    return db.query(JobApplication).order_by(JobApplication.date_applied.desc()).all()

@app.get("/api/applications/{id}", response_model=schemas.JobApplicationResponse)
def get_application(id: int, db: Session = Depends(get_db)):
    """Fetch a single job application by ID."""
    application = db.query(JobApplication).filter(JobApplication.id == id).first()
    if not application:
        raise HTTPException(status_code=404, detail="Job application not found")
    return application

@app.put("/api/applications/{id}/status", response_model=schemas.JobApplicationResponse)
def update_application_status(
    id: int, 
    status_update: schemas.JobApplicationUpdateStatus, 
    db: Session = Depends(get_db)
):
    """Update status of a specific job application."""
    application = db.query(JobApplication).filter(JobApplication.id == id).first()
    if not application:
        raise HTTPException(status_code=404, detail="Job application not found")
    
    application.status = status_update.status
    db.commit()
    db.refresh(application)
    return application

@app.get("/api/applications/{id}/download-base")
def download_base_resume(id: int, db: Session = Depends(get_db)):
    """Download the original uploaded PDF resume."""
    application = db.query(JobApplication).filter(JobApplication.id == id).first()
    if not application or not application.base_resume_path:
        raise HTTPException(status_code=404, detail="Application or file not found")
    
    if not os.path.exists(application.base_resume_path):
        raise HTTPException(status_code=404, detail="Base PDF file is missing on server")
        
    filename = f"{application.company_name.replace(' ', '_')}_Original_Resume.pdf"
    return FileResponse(
        path=application.base_resume_path,
        media_type="application/pdf",
        filename=filename
    )

@app.get("/api/applications/{id}/download-tailored")
def download_tailored_resume(id: int, db: Session = Depends(get_db)):
    """Download the generated tailored PDF resume."""
    application = db.query(JobApplication).filter(JobApplication.id == id).first()
    if not application or not application.tailored_resume_path:
        raise HTTPException(status_code=404, detail="Application or file not found")
    
    if not os.path.exists(application.tailored_resume_path):
        raise HTTPException(status_code=404, detail="Tailored PDF file is missing on server")
        
    filename = f"{application.company_name.replace(' ', '_')}_Tailored_Resume.pdf"
    return FileResponse(
        path=application.tailored_resume_path,
        media_type="application/pdf",
        filename=filename
    )

@app.delete("/api/applications/{id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_application(id: int, db: Session = Depends(get_db)):
    """Delete a job application record and its files from disk."""
    application = db.query(JobApplication).filter(JobApplication.id == id).first()
    if not application:
        raise HTTPException(status_code=404, detail="Job application not found")
    
    # Remove files if they exist
    if application.base_resume_path and os.path.exists(application.base_resume_path):
        try:
            os.remove(application.base_resume_path)
        except Exception as e:
            print(f"Error removing base resume file: {e}")
            
    if application.tailored_resume_path and os.path.exists(application.tailored_resume_path):
        try:
            os.remove(application.tailored_resume_path)
        except Exception as e:
            print(f"Error removing tailored resume file: {e}")
            
    db.delete(application)
    db.commit()
    return None
