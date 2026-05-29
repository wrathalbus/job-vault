import os
from dotenv import load_dotenv

load_dotenv()

class Settings:
    PROJECT_NAME: str = "Job Vault"
    LOG_LEVEL: str = os.getenv("LOG_LEVEL", "INFO")
    LOG_DIR: str = os.getenv("LOG_DIR", "logs")
    MONGODB_URI: str = os.getenv("MONGODB_URI", "mongodb://localhost:27017")
    MONGODB_DB_NAME: str = os.getenv("MONGODB_DB_NAME", "job_vault")
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "")
    GEMINI_MODEL: str = os.getenv("GEMINI_MODEL","gemini-2.5-flash")
    OLLAMA_BASE_URL: str = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")
    OLLAMA_MODEL: str = os.getenv("OLLAMA_MODEL", "llama3")
    DEFAULT_PROVIDER: str = os.getenv("DEFAULT_PROVIDER", "gemini")
    
    # Uploads config
    UPLOAD_DIR: str = "uploads"
    BASE_RESUMES_DIR: str = os.path.join(UPLOAD_DIR, "base_resumes")
    TAILORED_RESUMES_DIR: str = os.path.join(UPLOAD_DIR, "tailored_resumes")

settings = Settings()

# Ensure upload directories exist
os.makedirs(settings.BASE_RESUMES_DIR, exist_ok=True)
os.makedirs(settings.TAILORED_RESUMES_DIR, exist_ok=True)
os.makedirs(settings.LOG_DIR, exist_ok=True)
