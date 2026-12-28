"""User/auth schemas."""
from __future__ import annotations

from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field, ConfigDict


class UserCreate(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: str
    phone: Optional[str] = Field(default=None, min_length=7, max_length=30)
    password: str = Field(min_length=6, max_length=128)
    role: str = Field(default="user")


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: str
    phone: Optional[str] = None
    role: str
    blocked: bool = False
    created_at: datetime


class UserUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=120)
    email: Optional[str] = None
    phone: Optional[str] = Field(default=None, min_length=7, max_length=30)
    password: Optional[str] = Field(default=None, min_length=6, max_length=128)


class PhoneOtpRequest(BaseModel):
    phone: str = Field(min_length=7, max_length=20)
    role: str = Field(default="user")
    name: Optional[str] = Field(default=None, min_length=2, max_length=120)


class PhoneOtpVerify(BaseModel):
    phone: str = Field(min_length=7, max_length=20)
    otp: str = Field(min_length=2, max_length=6)
    role: str = Field(default="user")


class EmailOtpRequest(BaseModel):
    email: str = Field(min_length=6, max_length=255)
    role: str = Field(default="user")


class EmailOtpVerify(BaseModel):
    email: str = Field(min_length=6, max_length=255)
    otp: str = Field(min_length=2, max_length=8)
    role: str = Field(default="user")


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class MessageResponse(BaseModel):
    message: str
