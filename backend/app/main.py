from fastapi import FastAPI, Depends, HTTPException, Request, UploadFile, File, Form, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pymongo.database import Database
import os
import json
import logging
import uuid
import time
from datetime import datetime
from typing import List
from pydantic import ValidationError

from app.config import settings
from app.database import get_db
from app import schemas
from app.logging_config import configure_logging

configure_logging()
logger = logging.getLogger(__name__)

from app.services.pdf_service import extract_text_from_pdf, generate_resume_pdf
from app.services.gemini_service import gemini_service
from app.services.ollama_service import ollama_service

app = FastAPI(title=settings.PROJECT_NAME)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")


@app.middleware("http")
async def log_requests(request: Request, call_next):
    start_time = time.perf_counter()
    logger.info("request_started method=%s path=%s", request.method, request.url.path)
    try:
        response = await call_next(request)
    except Exception:
        elapsed_ms = (time.perf_counter() - start_time) * 1000
        logger.exception(
            "request_failed method=%s path=%s elapsed_ms=%.2f",
            request.method,
            request.url.path,
            elapsed_ms,
        )
        raise

    elapsed_ms = (time.perf_counter() - start_time) * 1000
    logger.info(
        "request_finished method=%s path=%s status_code=%s elapsed_ms=%.2f",
        request.method,
        request.url.path,
        response.status_code,
        elapsed_ms,
    )
    return response


@app.post("/api/tailor", status_code=status.HTTP_200_OK)
async def tailor_resume_endpoint(
    file: UploadFile = File(...),
    company_name: str = Form(...),
    job_title: str = Form(...),
    job_description: str = Form(...),
    provider: str = Form("gemini"),
    ollama_model: str = Form("llama3")
):
    provider_name = provider.lower()
    logger.info(
        "tailor_started company=%s job_title=%s provider=%s filename=%s",
        company_name,
        job_title,
        provider_name,
        file.filename,
    )
    if not file.filename.endswith(".pdf"):
        logger.warning("tailor_rejected_invalid_file filename=%s", file.filename)
        raise HTTPException(status_code=400, detail="Only PDF files are supported.")

    unique_filename = f"{uuid.uuid4()}_{file.filename}"
    base_resume_path = os.path.join(settings.BASE_RESUMES_DIR, unique_filename)

    try:
        with open(base_resume_path, "wb") as buffer:
            buffer.write(await file.read())
        logger.info("base_resume_saved path=%s", base_resume_path)
    except Exception as e:
        logger.exception("base_resume_save_failed path=%s", base_resume_path)
        raise HTTPException(status_code=500, detail=f"Failed to save file: {e}")

    try:
        extracted_text = extract_text_from_pdf(base_resume_path)
        logger.info(
            "base_resume_parsed path=%s extracted_chars=%s",
            base_resume_path,
            len(extracted_text),
        )
    except Exception as e:
        if os.path.exists(base_resume_path):
            os.remove(base_resume_path)
        logger.exception("base_resume_parse_failed path=%s", base_resume_path)
        raise HTTPException(status_code=422, detail=f"Failed to parse PDF: {e}")

    try:
        if provider_name == "ollama":
            logger.info("ai_tailor_call_started provider=ollama model=%s", ollama_model)
            tailored_json = ollama_service.tailor_resume(extracted_text, job_description, ollama_model)
        else:
            logger.info("ai_tailor_call_started provider=gemini")
            tailored_json = gemini_service.tailor_resume(extracted_text, job_description)
        tailored_json = schemas.TailoredResumeSchema.model_validate(tailored_json).model_dump()
        logger.info("tailor_completed company=%s job_title=%s provider=%s", company_name, job_title, provider_name)
    except Exception as e:
        if "limit exceeded" in str(e).lower() or "quota" in str(e).lower() or "429" in str(e):
            logger.warning("ai_tailor_rate_limited provider=%s error=%s", provider_name, e)
            raise HTTPException(status_code=429, detail=str(e))
        if isinstance(e, ValidationError):
            logger.warning("ai_tailor_validation_failed provider=%s error=%s", provider_name, e)
            raise HTTPException(status_code=422, detail=f"AI returned invalid resume data: {e}")
        logger.exception("ai_tailor_failed provider=%s", provider_name)
        raise HTTPException(status_code=502, detail=f"{provider.capitalize()} API failed: {e}")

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
    db: Database = Depends(get_db)
):
    logger.info("application_create_started company=%s job_title=%s", company_name, job_title)
    try:
        resume_data = json.loads(tailored_resume_json)
    except json.JSONDecodeError:
        logger.warning("application_create_invalid_json company=%s job_title=%s", company_name, job_title)
        raise HTTPException(status_code=400, detail="Invalid JSON for tailored_resume_json.")
    
    try:
        resume_data = schemas.TailoredResumeSchema.model_validate(resume_data).model_dump()
        tailored_resume_json = json.dumps(resume_data)
    except ValidationError as e:
        logger.warning("application_create_invalid_resume_data company=%s job_title=%s error=%s", company_name, job_title, e)
        raise HTTPException(status_code=422, detail=f"Cannot create PDF because resume data is incomplete: {e}")

    unique_filename = f"{uuid.uuid4()}_tailored_resume.pdf"
    tailored_resume_path = os.path.join(settings.TAILORED_RESUMES_DIR, unique_filename)

    try:
        success = generate_resume_pdf(resume_data, tailored_resume_path)
        if not success:
            raise Exception("PDF compilation error.")
        logger.info("tailored_pdf_created path=%s", tailored_resume_path)
    except Exception as e:
        logger.exception("tailored_pdf_create_failed path=%s", tailored_resume_path)
        raise HTTPException(status_code=500, detail=f"Failed to compile PDF: {e}")

    doc = {
        "company_name": company_name,
        "job_title": job_title,
        "job_description": job_description,
        "base_resume_path": base_resume_path,
        "tailored_resume_json": tailored_resume_json,
        "tailored_resume_path": tailored_resume_path,
        "status": status_str,
        "date_applied": datetime.utcnow()
    }

    result = db["applications"].insert_one(doc)
    doc["id"] = str(result.inserted_id)
    logger.info("application_created id=%s company=%s job_title=%s", doc["id"], company_name, job_title)
    return doc


@app.get("/api/applications", response_model=List[schemas.JobApplicationResponse])
def get_applications(db: Database = Depends(get_db)):
    apps = list(db["applications"].find().sort("date_applied", -1))
    for app in apps:
        app["id"] = str(app["_id"])
    logger.info("applications_listed count=%s", len(apps))
    return apps


@app.get("/api/applications/{id}", response_model=schemas.JobApplicationResponse)
def get_application(id: str, db: Database = Depends(get_db)):
    from bson import ObjectId
    doc = db["applications"].find_one({"_id": ObjectId(id)})
    if not doc:
        logger.warning("application_not_found id=%s", id)
        raise HTTPException(status_code=404, detail="Application not found")
    doc["id"] = str(doc["_id"])
    logger.info("application_fetched id=%s", id)
    return doc


@app.put("/api/applications/{id}/status", response_model=schemas.JobApplicationResponse)
def update_application_status(
    id: str,
    status_update: schemas.JobApplicationUpdateStatus,
    db: Database = Depends(get_db)
):
    from bson import ObjectId
    result = db["applications"].find_one_and_update(
        {"_id": ObjectId(id)},
        {"$set": {"status": status_update.status}},
        return_document=True
    )
    if not result:
        logger.warning("application_status_update_not_found id=%s status=%s", id, status_update.status)
        raise HTTPException(status_code=404, detail="Application not found")
    result["id"] = str(result["_id"])
    logger.info("application_status_updated id=%s status=%s", id, status_update.status)
    return result


@app.get("/api/applications/{id}/download-base")
def download_base_resume(id: str, db: Database = Depends(get_db)):
    from bson import ObjectId
    doc = db["applications"].find_one({"_id": ObjectId(id)})
    if not doc or not doc.get("base_resume_path"):
        logger.warning("base_resume_download_not_found id=%s", id)
        raise HTTPException(status_code=404, detail="Application or file not found")
    if not os.path.exists(doc["base_resume_path"]):
        logger.warning("base_resume_download_missing_file id=%s path=%s", id, doc["base_resume_path"])
        raise HTTPException(status_code=404, detail="Base PDF missing on server")
    filename = f"{doc['company_name'].replace(' ', '_')}_Original_Resume.pdf"
    logger.info("base_resume_downloaded id=%s path=%s", id, doc["base_resume_path"])
    return FileResponse(path=doc["base_resume_path"], media_type="application/pdf", filename=filename)


@app.get("/api/applications/{id}/download-tailored")
def download_tailored_resume(id: str, db: Database = Depends(get_db)):
    from bson import ObjectId
    doc = db["applications"].find_one({"_id": ObjectId(id)})
    if not doc or not doc.get("tailored_resume_path"):
        logger.warning("tailored_resume_download_not_found id=%s", id)
        raise HTTPException(status_code=404, detail="Application or file not found")
    if not os.path.exists(doc["tailored_resume_path"]):
        logger.warning("tailored_resume_download_missing_file id=%s path=%s", id, doc["tailored_resume_path"])
        raise HTTPException(status_code=404, detail="Tailored PDF missing on server")
    filename = f"{doc['company_name'].replace(' ', '_')}_Tailored_Resume.pdf"
    logger.info("tailored_resume_downloaded id=%s path=%s", id, doc["tailored_resume_path"])
    return FileResponse(path=doc["tailored_resume_path"], media_type="application/pdf", filename=filename)


@app.delete("/api/applications/{id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_application(id: str, db: Database = Depends(get_db)):
    from bson import ObjectId
    doc = db["applications"].find_one({"_id": ObjectId(id)})
    if not doc:
        logger.warning("application_delete_not_found id=%s", id)
        raise HTTPException(status_code=404, detail="Application not found")

    for path_key in ("base_resume_path", "tailored_resume_path"):
        path = doc.get(path_key)
        if path and os.path.exists(path):
            try:
                os.remove(path)
                logger.info("application_file_removed id=%s path_key=%s path=%s", id, path_key, path)
            except Exception as e:
                logger.warning("application_file_remove_failed id=%s path_key=%s path=%s error=%s", id, path_key, path, e)

    db["applications"].delete_one({"_id": ObjectId(id)})
    logger.info("application_deleted id=%s", id)
    return None


@app.get("/api/ollama-models")
async def get_ollama_models():
    import httpx
    try:
        url = f"{settings.OLLAMA_BASE_URL.rstrip('/')}/api/tags"
        logger.info("ollama_models_fetch_started url=%s", url)
        with httpx.Client(timeout=3.0) as client:
            response = client.get(url)
            response.raise_for_status()
            data = response.json()
            models_list = data.get("models", [])
            models = [m.get("name") for m in models_list if m.get("name")]
            logger.info("ollama_models_fetch_completed count=%s", len(models))
            return models
    except Exception as e:
        logger.warning("ollama_models_fetch_failed error=%s", e)
        raise HTTPException(
            status_code=503,
            detail=f"Unable to fetch Ollama models from {settings.OLLAMA_BASE_URL}. Ensure Ollama is running."
        )
