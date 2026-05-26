import os
import json
import re
import google.generativeai as genai
from app.config import settings
from typing import Dict, Any

class GeminiService:
    def __init__(self):
        self.api_key = settings.GEMINI_API_KEY
        if self.api_key:
            genai.configure(api_key=self.api_key)
            self.model = genai.GenerativeModel("gemini-1.5-flash")
        else:
            self.model = None

    def tailor_resume(self, base_resume_text: str, job_description: str) -> Dict[str, Any]:
        """Sends resume text and job description to Gemini and returns a tailored resume JSON."""
        if not self.api_key or not self.model:
            print("WARNING: GEMINI_API_KEY is not set. Using mock resume generator.")
            return self._generate_mock_resume(base_resume_text, job_description)

        prompt = f"""
You are an expert technical recruiter and resume writer.
Your task is to tailor a candidate's resume for a specific Job Description. 

INSTRUCTIONS:
1. Review the base resume text and the job description carefully.
2. Tailor the professional summary to highlight the candidate's experience that aligns directly with the job description.
3. For each work experience, rewrite the bullet points to highlight skills, responsibilities, and achievements relevant to the job description. Maintain absolute truthfulness—do NOT invent companies, job titles, dates, or experiences. Emphasize matching achievements using impact-driven metrics and action verbs.
4. Categorize skills into 'languages', 'frameworks_tools', and 'other'. Prioritize skills requested in the job description that the candidate possesses.
5. Tailor the descriptions of projects to highlight technologies and features relevant to the target job.
6. Return the tailored resume ONLY as a JSON object matching the schema below. Do not include any other conversational text, headers, or explanations.

JSON SCHEMA STRUCTURE:
{{
  "name": "Full Name of Candidate",
  "contact": {{
    "email": "Email address",
    "phone": "Phone number",
    "location": "City, State or Country",
    "linkedin": "LinkedIn URL or handle (e.g., linkedin.com/in/username)",
    "github": "GitHub URL or handle (e.g., github.com/username)",
    "website": "Personal portfolio or website (optional)"
  }},
  "summary": "Tailored professional summary",
  "experience": [
    {{
      "company": "Company Name",
      "position": "Job Title",
      "start_date": "Start Date (e.g., Jan 2020)",
      "end_date": "End Date or Present",
      "description": [
        "Tailored achievement bullet point 1",
        "Tailored achievement bullet point 2"
      ]
    }}
  ],
  "education": [
    {{
      "institution": "University/School Name",
      "degree": "Degree (e.g., Bachelor of Science)",
      "field_of_study": "Field (e.g., Computer Science)",
      "graduation_date": "Graduation Date (e.g., May 2022)",
      "details": "GPA, honors, or relevant coursework (optional)"
    }}
  ],
  "skills": {{
    "languages": ["Python", "JavaScript", "etc."],
    "frameworks_tools": ["React", "FastAPI", "Docker", "etc."],
    "other": ["Git", "Agile", "System Design", "etc."]
  }},
  "projects": [
    {{
      "name": "Project Name",
      "description": "Tailored project description showing relevance to the job.",
      "technologies": ["React", "Node.js", "etc."],
      "link": "Project link (optional)"
    }}
  ]
}}

BASE RESUME TEXT:
\"\"\"
{base_resume_text}
\"\"\"

JOB DESCRIPTION:
\"\"\"
{job_description}
\"\"\"
"""
        try:
            # Setup generation configuration to request JSON
            generation_config = {"response_mime_type": "application/json"}
            response = self.model.generate_content(
                prompt,
                generation_config=generation_config
            )
            
            raw_text = response.text
            cleaned_text = self._clean_json_string(raw_text)
            return json.loads(cleaned_text)
        except Exception as e:
            print(f"Error calling Gemini API or parsing response: {e}")
            # If JSON parsing or API fails, try generating content again without JSON mime type
            try:
                response = self.model.generate_content(prompt)
                cleaned_text = self._clean_json_string(response.text)
                return json.loads(cleaned_text)
            except Exception as e2:
                print(f"Second attempt failed: {e2}. Falling back to mock generator.")
                return self._generate_mock_resume(base_resume_text, job_description)

    def _clean_json_string(self, text: str) -> str:
        """Removes markdown code blocks if Gemini wraps the JSON output."""
        match = re.search(r"```json\s*(.*?)\s*```", text, re.DOTALL)
        if match:
            return match.group(1)
        match = re.search(r"```\s*(.*?)\s*```", text, re.DOTALL)
        if match:
            return match.group(1)
        return text.strip()

    def _generate_mock_resume(self, base_text: str, job_desc: str) -> Dict[str, Any]:
        """A simple mockup generator that splits base text to mimic resume parsing, used for testing."""
        # Clean inputs
        lines = [line.strip() for line in base_text.split("\n") if line.strip()]
        
        # Simple extraction of candidate name (first line is usually name)
        name = lines[0] if lines else "John Doe"
        
        # Extract email and phone using regex
        email_match = re.search(r'[\w\.-]+@[\w\.-]+\.\w+', base_text)
        phone_match = re.search(r'\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}', base_text)
        
        email = email_match.group(0) if email_match else "johndoe@example.com"
        phone = phone_match.group(0) if phone_match else "+1 (555) 019-2834"

        # Mocking tailored structure
        return {
            "name": name,
            "contact": {
                "email": email,
                "phone": phone,
                "location": "San Francisco, CA",
                "linkedin": "linkedin.com/in/johndoe",
                "github": "github.com/johndoe"
            },
            "summary": f"Experienced software engineer. Tailored professional summary highlighting alignment with: '{job_desc[:100]}...'",
            "experience": [
                {
                    "company": "Tech Corp",
                    "position": "Software Engineer",
                    "start_date": "Jun 2021",
                    "end_date": "Present",
                    "description": [
                        "Developed high-throughput services relevant to requirements in the job description.",
                        "Optimized database queries and API endpoints, improving overall system efficiency."
                    ]
                },
                {
                    "company": "InnoSoft",
                    "position": "Junior Developer",
                    "start_date": "Jan 2019",
                    "end_date": "May 2021",
                    "description": [
                        "Contributed to frontend and backend components using agile methodologies.",
                        "Collaborated with cross-functional teams to deploy features in production."
                    ]
                }
            ],
            "education": [
                {
                    "institution": "State University",
                    "degree": "Bachelor of Science",
                    "field_of_study": "Computer Science",
                    "graduation_date": "May 2019",
                    "details": "GPA 3.8/4.0"
                }
            ],
            "skills": {
                "languages": ["Python", "JavaScript", "SQL", "HTML/CSS"],
                "frameworks_tools": ["FastAPI", "React", "Node.js", "Docker", "Git"],
                "other": ["Agile", "REST APIs", "CI/CD"]
            },
            "projects": [
                {
                    "name": "Cloud Deployment Automation",
                    "description": "Designed and deployed containerized services on cloud infrastructure, mirroring key tools required in the target role.",
                    "technologies": ["Docker", "Python", "GitHub Actions"],
                    "link": "github.com/johndoe/cloud-deploy"
                }
            ]
        }
gemini_service = GeminiService()
