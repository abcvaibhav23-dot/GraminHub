from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, Field


LangMode = Literal["hindi", "english"]
CategoryHint = Literal["vehicle", "materials", "coming_soon", "unknown"]


class AISearchIn(BaseModel):
    query: str = Field(..., min_length=1, max_length=320)
    language: Optional[LangMode] = None


class AISearchOut(BaseModel):
    answer: str
    suggested_query: Optional[str] = None
    category_hint: CategoryHint = "unknown"
    tags: list[str] = Field(default_factory=list)
    provider: Literal["openai"] = "openai"
