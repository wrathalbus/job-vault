import os
import json
import re
import logging
import google.generativeai as genai
from google.api_core import exceptions as google_exceptions
from app.config import settings
from typing import Dict, Any




from app.services.prompts import RESUME_TAILORING_PROMPT

logger = logging.getLogger(__name__)


class GeminiService:
    def __init__(self):
        self.api_key = settings.GEMINI_API_KEY
        self.gemini_model = settings.GEMINI_MODEL
        if self.api_key:
            genai.configure(api_key=self.api_key)
            self.model = genai.GenerativeModel(self.gemini_model)
            logger.info("gemini_service_initialized model=%s", self.gemini_model)
        else:
            self.model = None
            logger.warning("gemini_service_missing_api_key")

    def tailor_resume(self, base_resume_text: str, job_description: str) -> Dict[str, Any]:
        """Sends resume text and job description to Gemini and returns a tailored resume JSON."""
        if not self.api_key or not self.model:
            raise ValueError("GEMINI_API_KEY is not set or Gemini model is not initialized.")

        prompt = RESUME_TAILORING_PROMPT.format(
            base_resume_text=base_resume_text,
            job_description=job_description
        )
        try:
            logger.info("gemini_generate_started model=%s", self.gemini_model)
            response = self.model.generate_content(prompt)
            
            raw_text = response.text
            cleaned_text = self._clean_json_string(raw_text)
            result = json.loads(cleaned_text)
            logger.info("gemini_generate_completed model=%s response_chars=%s", self.gemini_model, len(raw_text))
            logger.info("gemini_generate_result model=%s generated result: %s .. %s", self.gemini_model, cleaned_text[:200], cleaned_text[-50:])  # Log the first 200 chars of the result for debugging)
            return result
        except google_exceptions.ResourceExhausted as e:
            logger.warning("gemini_quota_exceeded model=%s error=%s", self.gemini_model, e)
            raise RuntimeError("Gemini API limit exceeded. Please wait for your quota to reset or switch to Ollama.")
        except Exception as e:
            if "429" in str(e):
                logger.warning("gemini_rate_limited model=%s error=%s", self.gemini_model, e)
                raise RuntimeError("Gemini API limit exceeded. Please wait for your quota to reset or switch to Ollama.")
            logger.exception("gemini_generate_failed model=%s", self.gemini_model)
            raise Exception(f"Gemini API call failed: {e}")

    def _clean_json_string(self, text: str) -> str:
        """Removes markdown code blocks if Gemini wraps the JSON output."""
        match = re.search(r"```json\s*(.*?)\s*```", text, re.DOTALL)
        if match:
            return match.group(1)
        match = re.search(r"```\s*(.*?)\s*```", text, re.DOTALL)
        if match:
            return match.group(1)
        return text.strip()

gemini_service = GeminiService()
