"""OTP delivery integrations."""
from __future__ import annotations

import logging
import smtplib
from email.message import EmailMessage

import httpx

from app.core.config import IS_VERCEL_DEPLOYMENT, settings
from app.core.exceptions import ServiceUnavailableError, ValidationError


logger = logging.getLogger(__name__)


def _build_email_otp_content(otp_code: str) -> tuple[str, str, str]:
    subject = "Your GraminHub verification code"
    text_body = (
        f"Your GraminHub verification code is {otp_code}. "
        f"It expires in {settings.OTP_EXPIRY_MINUTES} minutes.\n\n"
        "If you did not request this code, you can ignore this email."
    )
    html_body = (
        "<p>Your GraminHub verification code is:</p>"
        f'<p style="font-size:24px;font-weight:bold;letter-spacing:4px">{otp_code}</p>'
        f"<p>This code expires in {settings.OTP_EXPIRY_MINUTES} minutes.</p>"
        "<p>If you did not request this code, you can ignore this email.</p>"
    )
    return subject, text_body, html_body


def _send_email_otp_via_resend(*, email: str, role: str, otp_code: str) -> None:
    if not settings.RESEND_API_KEY or not settings.OTP_FROM_EMAIL:
        raise ServiceUnavailableError("Email OTP delivery is not configured")

    subject, text_body, html_body = _build_email_otp_content(otp_code)
    payload = {
        "from": settings.OTP_FROM_EMAIL,
        "to": [email],
        "subject": subject,
        "text": text_body,
        "html": html_body,
    }
    try:
        response = httpx.post(
            "https://api.resend.com/emails",
            json=payload,
            headers={"Authorization": f"Bearer {settings.RESEND_API_KEY}"},
            timeout=8.0,
        )
    except httpx.HTTPError as exc:
        logger.warning("Email OTP delivery request failed provider=resend role=%s", role)
        raise ServiceUnavailableError("Email OTP delivery failed") from exc

    if response.status_code >= 400:
        logger.warning(
            "Email OTP provider returned an error provider=resend role=%s status=%s",
            role,
            response.status_code,
        )
        raise ServiceUnavailableError("Email OTP delivery failed")


def _send_email_otp_via_smtp(*, email: str, role: str, otp_code: str) -> None:
    from_email = settings.OTP_FROM_EMAIL or settings.SMTP_USERNAME
    if not settings.SMTP_HOST or not settings.SMTP_USERNAME or not settings.SMTP_PASSWORD or not from_email:
        raise ServiceUnavailableError("Email OTP delivery is not configured")

    subject, text_body, html_body = _build_email_otp_content(otp_code)
    message = EmailMessage()
    message["Subject"] = subject
    message["From"] = from_email
    message["To"] = email
    message.set_content(text_body)
    message.add_alternative(html_body, subtype="html")

    try:
        if settings.SMTP_USE_SSL or settings.SMTP_PORT == 465:
            with smtplib.SMTP_SSL(settings.SMTP_HOST, settings.SMTP_PORT, timeout=8.0) as server:
                server.login(settings.SMTP_USERNAME, settings.SMTP_PASSWORD)
                server.send_message(message)
        else:
            with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=8.0) as server:
                server.ehlo()
                server.starttls()
                server.ehlo()
                server.login(settings.SMTP_USERNAME, settings.SMTP_PASSWORD)
                server.send_message(message)
    except (OSError, smtplib.SMTPException) as exc:
        logger.warning("Email OTP delivery failed provider=smtp role=%s", role)
        raise ServiceUnavailableError("Email OTP delivery failed") from exc


def send_otp(*, phone: str, role: str, otp_code: str) -> None:
    mode = settings.OTP_DELIVERY_MODE
    if mode == "console":
        if IS_VERCEL_DEPLOYMENT:
            raise ValidationError("Console OTP delivery is not allowed in Vercel deployments")
        logger.info("OTP delivery console mode role=%s phone=%s otp=%s", role, phone, otp_code)
        return

    if mode == "webhook":
        if not settings.OTP_WEBHOOK_URL:
            raise ValidationError("OTP webhook URL is not configured")
        headers = {"Content-Type": "application/json"}
        if settings.OTP_WEBHOOK_TOKEN:
            headers["Authorization"] = f"Bearer {settings.OTP_WEBHOOK_TOKEN}"

        payload = {"phone": phone, "role": role, "otp": otp_code}
        try:
            response = httpx.post(
                settings.OTP_WEBHOOK_URL,
                json=payload,
                headers=headers,
                timeout=8.0,
            )
        except httpx.HTTPError as exc:
            logger.warning("OTP webhook request failed role=%s phone=%s error=%s", role, phone, str(exc))
            raise ValidationError("OTP delivery failed") from exc

        if response.status_code >= 400:
            logger.warning(
                "OTP webhook non-success role=%s phone=%s status=%s body=%s",
                role,
                phone,
                response.status_code,
                response.text[:200],
            )
            raise ValidationError("OTP delivery failed")
        return

    raise ValidationError("Unsupported OTP_DELIVERY_MODE")


def send_email_otp(*, email: str, role: str, otp_code: str) -> None:
    if settings.EMAIL_OTP_DELIVERY_MODE == "console":
        if IS_VERCEL_DEPLOYMENT or settings.APP_ENV.lower() == "production":
            raise ServiceUnavailableError("Console email OTP delivery is not allowed in production")
        logger.info("Email OTP local console mode role=%s otp=%s", role, otp_code)
        return

    if settings.EMAIL_OTP_DELIVERY_MODE == "resend":
        _send_email_otp_via_resend(email=email, role=role, otp_code=otp_code)
        return

    if settings.EMAIL_OTP_DELIVERY_MODE == "smtp":
        _send_email_otp_via_smtp(email=email, role=role, otp_code=otp_code)
        return

    raise ValidationError("Unsupported EMAIL_OTP_DELIVERY_MODE")
