from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional
from datetime import datetime

# Resume Sub-Schemas for Gemini output structure
class ContactInfo(BaseModel):
    email: Optional[str] = ""
    phone: Optional[str] = ""
    location: Optional[str] = ""
    linkedin: Optional[str] = ""
    github: Optional[str] = ""
    website: Optional[str] = ""

class ExperienceItem(BaseModel):
    company: str
    position: str
    start_date: str
    end_date: str
    description: List[str] = Field(description="Tailored achievements and responsibilities, bullet points aligning with the job description")

class EducationItem(BaseModel):
    institution: str
    degree: str
    field_of_study: str
    graduation_date: str
    details: Optional[str] = ""

class ProjectItem(BaseModel):
    name: str
    description: str
    technologies: List[str]
    link: Optional[str] = ""

class Skills(BaseModel):
    languages: List[str] = []
    frameworks_tools: List[str] = []
    other: List[str] = []

class TailoredResumeSchema(BaseModel):
    name: str
    contact: ContactInfo
    summary: str = Field(description="A professional summary tailored to highlight matching experience for the job description")
    experience: List[ExperienceItem]
    education: List[EducationItem]
    skills: Skills
    projects: List[ProjectItem] = []

# Job Application Schemas
class JobApplicationBase(BaseModel):
    company_name: str
    job_title: str
    job_description: str
    status: str = "Applied"

class JobApplicationCreate(JobApplicationBase):
    base_resume_path: str
    tailored_resume_json: str  # JSON String of the tailored resume
    tailored_resume_path: str

class JobApplicationUpdateStatus(BaseModel):
    status: str

class JobApplicationResponse(JobApplicationBase):
    id: int
    date_applied: datetime
    base_resume_path: str
    tailored_resume_json: str
    tailored_resume_path: str

    class Config:
        from_attributes = True
