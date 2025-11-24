import os
import json
from typing import AsyncIterator, Dict, Any, List

import httpx
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

LLM_PROVIDER_URL = os.getenv("LLM_PROVIDER_URL", "https://api.openai.com/v1")
LLM_API_KEY = os.getenv("LLM_API_KEY", "")
LLM_MODEL = os.getenv("LLM_MODEL", "gpt-4o-mini")
LLM_MAX_TOKENS = int(os.getenv("LLM_MAX_TOKENS", "700"))
LLM_TIMEOUT_MS = int(os.getenv("LLM_TIMEOUT_MS", "60000"))

HEADERS = {
    "Authorization": f"Bearer {LLM_API_KEY}",
    "Content-Type": "application/json",
}

class LLMError(Exception):
    pass

async def stream_strategy(messages: List[Dict[str, Any]]) -> AsyncIterator[str]:
    if not LLM_API_KEY:
        raise LLMError("LLM_API_KEY not configured")

    url = f"{LLM_PROVIDER_URL.rstrip('/')}/chat/completions"
    payload = {
        "model": LLM_MODEL,
        "stream": True,
        "max_tokens": LLM_MAX_TOKENS,
        "temperature": 0.2,
        "messages": messages,
    }

    timeout = httpx.Timeout(LLM_TIMEOUT_MS / 1000.0, connect=20.0)
    try:
        async with httpx.AsyncClient(http2=False, timeout=timeout) as client:
            async with client.stream("POST", url, headers=HEADERS, json=payload) as resp:
                try:
                    resp.raise_for_status()
                except httpx.HTTPStatusError as exc:
                    snippet = ""
                    try:
                        snippet = await resp.aread()
                        snippet = snippet[:500].decode("utf-8", errors="replace")
                    except Exception:
                        snippet = exc.response.reason_phrase or ""
                    raise LLMError(
                        f"LLM request failed ({exc.response.status_code}): {snippet}"
                    ) from exc

                async for line in resp.aiter_lines():
                    if not line:
                        continue
                    if line.startswith("data: "):
                        data = line[len("data: ") :]
                    else:
                        data = line
                    if data.strip() == "[DONE]":
                        break
                    try:
                        obj = json.loads(data)
                    except Exception:
                        # Some providers send raw chunks; forward line as-is
                        yield json.dumps({"type": "raw", "chunk": data}) + "\n"
                        continue
                    delta = obj.get("choices", [{}])[0].get("delta", {})
                    content = delta.get("content")
                    if content:
                        yield json.dumps({"type": "message", "chunk": content}) + "\n"
    except httpx.HTTPError as exc:
        raise LLMError(f"LLM request error: {exc}") from exc
    except Exception as exc:  # pragma: no cover - safety net for unexpected issues
        raise LLMError(f"Unexpected LLM streaming error: {exc}") from exc
    # signal done
    yield json.dumps({"type": "done"}) + "\n"
