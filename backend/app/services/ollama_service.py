import httpx
import json
import re
import logging
from app.config import settings
from app.services.prompts import RESUME_TAILORING_PROMPT
from typing import Dict, Any

logger = logging.getLogger(__name__)


class OllamaService:
    def __init__(self):
        self.base_url = settings.OLLAMA_BASE_URL
        self.default_model = settings.OLLAMA_MODEL
        logger.info("ollama_service_initialized base_url=%s default_model=%s", self.base_url, self.default_model)

    def tailor_resume(self, base_resume_text: str, job_description: str, model_name: str = None) -> Dict[str, Any]:
        """Sends resume text and job description to Ollama and returns a tailored resume JSON."""
        model = model_name or self.default_model
        prompt = RESUME_TAILORING_PROMPT.format(
            base_resume_text=base_resume_text,
            job_description=job_description
        )

        headers = {"Content-Type": "application/json"}
        payload = {
            "model": model,
            "messages": [
                {
                    "role": "user",
                    "content": prompt
                }
            ],
            "stream": False,
            "format": "json"
        }

        try:
            # We connect to Ollama's chat API endpoint
            url = f"{self.base_url.rstrip('/')}/api/chat"
            logger.info("ollama_generate_started model=%s url=%s", model, url)
            
            # Using httpx with a long timeout (60s) as local LLM inference can take some time
            with httpx.Client(timeout=90.0) as client:
                response = client.post(url, json=payload, headers=headers)
                response.raise_for_status()
                
                result = response.json()
                raw_text = result["message"]["content"]
                
                cleaned_text = self._clean_json_string(raw_text)
                result = json.loads(cleaned_text)
                logger.info("ollama_generate_completed model=%s response_chars=%s", model, len(raw_text))
                logger.info("ollama_generate_result model=%s generated result: %s .. %s", model, cleaned_text[:200], cleaned_text[-50:])  # Log the first 200 chars of the result for debugging)
                return result
                
        except httpx.HTTPError as he:
            logger.warning("ollama_http_error model=%s base_url=%s error=%s", model, self.base_url, he)
            raise Exception(f"Failed to communicate with Ollama server at {self.base_url}. Ensure it is running and model '{model}' is installed.")
        except json.JSONDecodeError as jde:
            logger.warning("ollama_json_parse_failed model=%s error=%s", model, jde)
            # Try a second attempt without format=json or try cleaning again
            raise Exception(f"Ollama returned a response that could not be parsed as JSON: {raw_text[:200]}...")
        except Exception as e:
            logger.exception("ollama_generate_failed model=%s", model)
            raise e

    def _clean_json_string(self, text: str) -> str:
        """Removes markdown code blocks if the model wraps the JSON output."""
        match = re.search(r"```json\s*(.*?)\s*```", text, re.DOTALL)
        if match:
            return match.group(1)
        match = re.search(r"```\s*(.*?)\s*```", text, re.DOTALL)
        if match:
            return match.group(1)
        return text.strip()

ollama_service = OllamaService()
