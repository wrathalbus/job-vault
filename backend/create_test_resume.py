import sys
import os

# Include app directory in path
sys.path.append(os.path.join(os.path.dirname(__file__), 'app'))

from app.services.pdf_service import generate_resume_pdf

resume = {
    "name": "Jane Developer",
    "contact": {
        "email": "jane.dev@example.com",
        "phone": "+1 (555) 123-4567",
        "location": "Boston, MA",
        "linkedin": "linkedin.com/in/janedev",
        "github": "github.com/janedev"
    },
    "summary": "Accomplished software engineer with 5 years of experience building scalable backend services and responsive web applications.",
    "experience": [
        {
            "company": "Tech Innovations Inc.",
            "position": "Software Engineer",
            "start_date": "Jun 2021",
            "end_date": "Present",
            "description": [
                "Led design and implementation of microservices architecture using Python, FastAPI, and Postgres.",
                "Optimized critical database query performance, reducing service response time by 40%.",
                "Built user-facing React dashboards, driving customer engagement by 15%."
            ]
        }
    ],
    "skills": {
        "languages": ["Python", "SQL", "JavaScript", "HTML/CSS"],
        "frameworks_tools": ["FastAPI", "React", "PostgreSQL", "Docker", "Git"],
        "other": ["REST APIs", "Agile", "System Design"]
    },
    "projects": [
        {
            "name": "E-Commerce Pipeline",
            "description": "Constructed an automated transactional order processing queue using Redis and celery.",
            "technologies": ["Python", "Redis", "Celery"]
        }
    ],
    "education": [
        {
            "institution": "Northeastern University",
            "degree": "BS",
            "field_of_study": "Computer Science",
            "graduation_date": "May 2021"
        }
    ]
}

generate_resume_pdf(resume, "sample_resume.pdf")
print("Generated sample_resume.pdf successfully!")
