import requests
import json
import logging
from typing import Dict, Any, Type
from pydantic import BaseModel

logger = logging.getLogger("OllamaConnector")

class OllamaConnector:
    """
    Connector for local Ollama instances.
    Used for OCR and Image Recognition in the Portfolio Scanner module.
    """
    def __init__(self, base_url: str = "http://localhost:11434", model: str = "gemma3:12b"):
        self.base_url = base_url
        self.model = model

    _DEFAULT_SYSTEM_PROMPT = (
        "You are a specialized OCR and financial data extractor. "
        "Extract portfolio positions and weights accurately from the provided images. "
        "Return ONLY valid JSON matching the schema."
    )

    def generate_structured(
        self,
        prompt: str,
        schema: Type[BaseModel],
        images: list = None,
        temperature: float = 0.1,
        system_prompt: str = None,
    ) -> BaseModel:
        """
        Generates a structured output matching the provided Pydantic schema.
        Supports multimodal input (images) and a custom system prompt.
        """
        logger.info(f"Sending structured request to Ollama ({self.model})...")

        json_schema = schema.model_json_schema()

        message: Dict[str, Any] = {"role": "user", "content": prompt}
        if images:
            message["images"] = images

        payload = {
            "model": self.model,
            "messages": [
                {
                    "role": "system",
                    "content": system_prompt or self._DEFAULT_SYSTEM_PROMPT,
                },
                message,
            ],
            "format": json_schema,
            "stream": False,
            "options": {"temperature": temperature},
        }
        
        try:
            response = requests.post(f"{self.base_url}/api/chat", json=payload)
            response.raise_for_status()
            
            result_json = response.json()
            message_content = result_json.get("message", {}).get("content", "{}")
            
            parsed_data = schema.model_validate_json(message_content)
            return parsed_data
            
        except Exception as e:
            logger.error(f"Ollama/Vision request failed: {e}")
            raise e
