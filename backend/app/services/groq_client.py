import logging
from typing import Dict, List

from groq import Groq

from app.core.config import get_settings

logger = logging.getLogger(__name__)


class GroqNotConfiguredError(RuntimeError):
    """Raised when GROQ_API_KEY is missing or unconfigured."""


class GroqClientService:
    """Thin wrapper around the Groq SDK for chat completions."""

    def __init__(self) -> None:
        self.settings = get_settings()

    @property
    def is_configured(self) -> bool:
        return self.settings.is_groq_configured

    def generate_chat_completion(
        self,
        messages: List[Dict[str, str]],
        temperature: float = 0.2,
        max_tokens: int = 900,
    ) -> tuple[str, str]:
        """Return (assistant_text, model_used) from Groq API."""
        if not self.is_configured:
            raise GroqNotConfiguredError(
                "GROQ_API_KEY is not configured. Please add a valid GROQ_API_KEY in backend/.env."
            )

        client = Groq(api_key=self.settings.GROQ_API_KEY)
        model_name = self.settings.GROQ_MODEL

        response = client.chat.completions.create(
            model=model_name,
            messages=messages,
            temperature=temperature,
            max_tokens=max_tokens,
        )
        content = response.choices[0].message.content or ""
        return content.strip(), model_name
