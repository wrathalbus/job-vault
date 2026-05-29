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

class ExperienceSubHeading(BaseModel):
    title: str
    bullets: List[str] = Field(default_factory=list)

class ExperienceItem(BaseModel):
    company: str
    position: str
    location: Optional[str] = ""
    start_date: str
    end_date: str
    description: List[str] = Field(default_factory=list, description="Tailored achievements and responsibilities, bullet points aligning with the job description")
    sub_headings: List[ExperienceSubHeading] = Field(default_factory=list)

class EducationItem(BaseModel):
    institution: str
    degree: str
    field_of_study: str
    graduation_date: str
    location: Optional[str] = ""
    details: Optional[str] = ""

class ProjectItem(BaseModel):
    name: str
    description: str
    bullets: List[str] = Field(default_factory=list)
    technologies: List[str] = Field(default_factory=list)
    link: Optional[str] = ""

class Skills(BaseModel):
    languages: List[str] = Field(default_factory=list)
    genai_llms: List[str] = Field(default_factory=list)
    frameworks_tools: List[str] = Field(default_factory=list)
    mlops_cloud: List[str] = Field(default_factory=list)
    databases: List[str] = Field(default_factory=list)
    other: List[str] = Field(default_factory=list)

class TailoredResumeSchema(BaseModel):
    name: str
    title: Optional[str] = ""
    contact: ContactInfo
    summary: str = Field(description="A professional summary tailored to highlight matching experience for the job description")
    experience: List[ExperienceItem]
    education: List[EducationItem]
    skills: Skills
    projects: List[ProjectItem] = Field(default_factory=list)
    spoken_languages: List[str] = Field(default_factory=list)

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
    id: str
    date_applied: datetime
    base_resume_path: str
    tailored_resume_json: str
    tailored_resume_path: str

    class Config:
        from_attributes = True
