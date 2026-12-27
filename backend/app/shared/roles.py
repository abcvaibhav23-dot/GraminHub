"""Role primitives used across v2 domains."""
from __future__ import annotations

from enum import Enum
from typing import Optional


class Role(str, Enum):
    SUPER_ADMIN = "SUPER_ADMIN"
    ADMIN = "ADMIN"
    SUPPLIER = "SUPPLIER"
    BUYER = "BUYER"


def role_from_v1(role: Optional[str]) -> Role:
    normalized = (role or "").strip().lower()
    if normalized == "admin":
        return Role.ADMIN
    if normalized == "supplier":
        return Role.SUPPLIER
    return Role.BUYER
