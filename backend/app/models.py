from sqlalchemy import Column, Integer, String, Text, DateTime
from datetime import datetime
from app.database import Base

class JobApplication(Base):
    __tablename__ = "job_applications"

    id = Column(Integer, primary_key=True, index=True)
    company_name = Column(String, nullable=False)
    job_title = Column(String, nullable=False)
    date_applied = Column(DateTime, default=datetime.utcnow)
    job_description = Column(Text, nullable=False)
    base_resume_path = Column(String, nullable=False)
    tailored_resume_json = Column(Text, nullable=False)  # Stores the JSON representation of the tailored resume
    tailored_resume_path = Column(String, nullable=False) # Path to the generated PDF
    status = Column(String, default="Applied") # Applied, Interviewing, Offered, Rejected
