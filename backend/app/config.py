import os
from dotenv import load_dotenv

load_dotenv()

class Settings:
    PROJECT_NAME: str = "Job Vault"
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./job_vault.db")
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "")
    
    # Uploads config
    UPLOAD_DIR: str = "uploads"
    BASE_RESUMES_DIR: str = os.path.join(UPLOAD_DIR, "base_resumes")
    TAILORED_RESUMES_DIR: str = os.path.join(UPLOAD_DIR, "tailored_resumes")

settings = Settings()

# Ensure upload directories exist
os.makedirs(settings.BASE_RESUMES_DIR, exist_ok=True)
os.makedirs(settings.TAILORED_RESUMES_DIR, exist_ok=True)
