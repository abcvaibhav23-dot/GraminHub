import pytest

from app.api import auth
from conftest import otp_login, register_and_login
from app.core.config import settings
from app.core.exceptions import ServiceUnavailableError, ValidationError
from app.services import otp_delivery_service


def test_user_registration_and_login(client):
    phone = "9000000010"
    reg = client.post(
        "/api/auth/register",
        json={
            "name": "User One",
            "email": "user1@example.com",
            "phone": phone,
            "password": "secret123",
            "role": "user",
        },
    )
    assert reg.status_code == 200
    assert reg.json()["email"] == "user1@example.com"
    registered_user_id = reg.json()["id"]

    token = otp_login(client, phone=phone, role="user", name="User One")
    assert token
    me = client.get("/api/users/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200
    assert me.json()["id"] == registered_user_id


def test_auth_protection_requires_token(client):
    response = client.get("/api/users/me")
    assert response.status_code == 401


def test_auth_protection_with_token(client):
    token = register_and_login(
        client,
        name="Protected User",
        email="protected@example.com",
        password="secret123",
        role="user",
    )
    response = client.get("/api/users/me", headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 200
    assert response.json()["email"] == "protected@example.com"


def test_duplicate_registration_returns_conflict(client):
    payload = {
        "name": "Dup User",
        "email": "dup@example.com",
        "password": "secret123",
        "role": "user",
    }
    first = client.post("/api/auth/register", json=payload)
    assert first.status_code == 200

    second = client.post("/api/auth/register", json=payload)
    assert second.status_code == 409
    assert second.json()["detail"] == "Email already exists"


def test_public_admin_registration_is_blocked(client):
    reg = client.post(
        "/api/auth/register",
        json={
            "name": "Public Admin",
            "email": "public-admin@example.com",
            "phone": "9000000999",
            "password": "secret123",
            "role": "admin",
        },
    )
    assert reg.status_code == 403
    assert reg.json()["detail"] == "Admin registration is restricted"


def test_request_id_header_exists(client):
    health = client.get("/health")
    assert health.status_code == 200
    assert "X-Request-ID" in health.headers


def test_user_can_edit_own_profile(client):
    token = register_and_login(
        client,
        name="Edit Profile User",
        email="edit-profile@example.com",
        password="secret123",
        role="user",
    )

    update = client.put(
        "/api/users/me",
        json={"name": "Updated User", "email": "updated-profile@example.com"},
        headers={"Authorization": f"Bearer {token}"},
    )
    assert update.status_code == 200
    assert update.json()["name"] == "Updated User"
    assert update.json()["email"] == "updated-profile@example.com"

    me_after_update = client.get("/api/users/me", headers={"Authorization": f"Bearer {token}"})
    assert me_after_update.status_code == 200
    phone = me_after_update.json()["phone"]

    relogin_token = otp_login(client, phone=phone, role="user", name="Updated User")
    assert relogin_token


def test_phone_otp_login_for_user_and_supplier(client):
    otp_user = client.post(
        "/api/auth/otp/request",
        json={"phone": "9000000101", "role": "user", "name": "OTP User"},
    )
    assert otp_user.status_code == 200
    user_otp_code = otp_user.json()["otp"]
    assert len(user_otp_code) == settings.OTP_CODE_LENGTH

    verify_user = client.post(
        "/api/auth/otp/verify",
        json={"phone": "9000000101", "role": "user", "otp": user_otp_code},
    )
    assert verify_user.status_code == 200
    user_token = verify_user.json()["access_token"]

    user_me = client.get("/api/users/me", headers={"Authorization": f"Bearer {user_token}"})
    assert user_me.status_code == 200
    assert user_me.json()["role"] == "user"

    otp_supplier = client.post(
        "/api/auth/otp/request",
        json={"phone": "9000000102", "role": "supplier", "name": "OTP Supplier"},
    )
    assert otp_supplier.status_code == 200
    supplier_otp_code = otp_supplier.json()["otp"]
    assert len(supplier_otp_code) == settings.OTP_CODE_LENGTH

    verify_supplier = client.post(
        "/api/auth/otp/verify",
        json={"phone": "9000000102", "role": "supplier", "otp": supplier_otp_code},
    )
    assert verify_supplier.status_code == 200
    supplier_token = verify_supplier.json()["access_token"]

    supplier_me = client.get("/api/users/me", headers={"Authorization": f"Bearer {supplier_token}"})
    assert supplier_me.status_code == 200
    assert supplier_me.json()["role"] == "supplier"


def test_email_otp_login_creates_user_only_after_verified_code(client, monkeypatch):
    monkeypatch.setattr(auth, "send_email_otp", lambda **kwargs: None)
    monkeypatch.setattr(auth, "IS_VERCEL_DEPLOYMENT", False)
    monkeypatch.setattr(settings, "OTP_EXPOSE_IN_RESPONSE", True)

    requested = client.post(
        "/api/auth/otp/email/request",
        json={"email": "Buyer@Example.com", "role": "user"},
    )
    assert requested.status_code == 200
    assert requested.json()["email"] == "buyer@example.com"
    assert "otp" in requested.json()

    token_response = client.post(
        "/api/auth/otp/email/verify",
        json={"email": "buyer@example.com", "role": "user", "otp": requested.json()["otp"]},
    )
    assert token_response.status_code == 200

    current_user = client.get(
        "/api/users/me",
        headers={"Authorization": f"Bearer {token_response.json()['access_token']}"},
    )
    assert current_user.status_code == 200
    assert current_user.json()["email"] == "buyer@example.com"
    assert current_user.json()["role"] == "user"


def test_email_otp_admin_requires_allowlisted_email(client, monkeypatch):
    monkeypatch.setattr(auth, "send_email_otp", lambda **kwargs: None)
    monkeypatch.setattr(auth, "IS_VERCEL_DEPLOYMENT", False)
    monkeypatch.setattr(settings, "OTP_EXPOSE_IN_RESPONSE", True)
    monkeypatch.setattr(settings, "ADMIN_EMAIL_ALLOWLIST", "owner@example.com")

    blocked = client.post(
        "/api/auth/otp/email/request",
        json={"email": "other@example.com", "role": "admin"},
    )
    assert blocked.status_code == 403

    requested = client.post(
        "/api/auth/otp/email/request",
        json={"email": "OWNER@example.com", "role": "admin"},
    )
    assert requested.status_code == 200
    token_response = client.post(
        "/api/auth/otp/email/verify",
        json={"email": "owner@example.com", "role": "admin", "otp": requested.json()["otp"]},
    )
    assert token_response.status_code == 200


def test_vercel_email_otp_response_never_exposes_code(client, monkeypatch):
    monkeypatch.setattr(auth, "send_email_otp", lambda **kwargs: None)
    monkeypatch.setattr(auth, "IS_VERCEL_DEPLOYMENT", True)
    monkeypatch.setattr(settings, "OTP_EXPOSE_IN_RESPONSE", True)

    response = client.post(
        "/api/auth/otp/email/request",
        json={"email": "buyer@example.com", "role": "user"},
    )

    assert response.status_code == 200
    assert "otp" not in response.json()


def test_resend_email_otp_requires_provider_credentials(monkeypatch):
    monkeypatch.setattr(settings, "EMAIL_OTP_DELIVERY_MODE", "resend")
    monkeypatch.setattr(settings, "RESEND_API_KEY", "")
    monkeypatch.setattr(settings, "OTP_FROM_EMAIL", "")

    with pytest.raises(ServiceUnavailableError, match="not configured"):
        otp_delivery_service.send_email_otp(
            email="buyer@example.com",
            role="user",
            otp_code="123456",
        )


def test_email_otp_endpoint_reports_missing_provider_configuration(client, monkeypatch):
    monkeypatch.setattr(settings, "EMAIL_OTP_DELIVERY_MODE", "resend")
    monkeypatch.setattr(settings, "RESEND_API_KEY", "")
    monkeypatch.setattr(settings, "OTP_FROM_EMAIL", "")

    response = client.post(
        "/api/auth/otp/email/request",
        json={"email": "provider-missing@example.com", "role": "user"},
    )

    assert response.status_code == 503
    assert response.json()["detail"] == "Email OTP delivery is not configured"


def test_resend_email_otp_sends_to_configured_recipient(monkeypatch):
    monkeypatch.setattr(settings, "EMAIL_OTP_DELIVERY_MODE", "resend")
    monkeypatch.setattr(settings, "RESEND_API_KEY", "test-api-key")
    monkeypatch.setattr(settings, "OTP_FROM_EMAIL", "login@example.com")
    request_data = {}

    def fake_post(url, **kwargs):
        request_data.update({"url": url, **kwargs})
        return otp_delivery_service.httpx.Response(
            200,
            request=otp_delivery_service.httpx.Request("POST", url),
        )

    monkeypatch.setattr(otp_delivery_service.httpx, "post", fake_post)
    otp_delivery_service.send_email_otp(
        email="buyer@example.com",
        role="user",
        otp_code="123456",
    )

    assert request_data["url"] == "https://api.resend.com/emails"
    assert request_data["headers"]["Authorization"] == "Bearer test-api-key"
    assert request_data["json"]["from"] == "login@example.com"
    assert request_data["json"]["to"] == ["buyer@example.com"]
    assert "123456" in request_data["json"]["text"]


def test_smtp_email_otp_requires_provider_credentials(monkeypatch):
    monkeypatch.setattr(settings, "EMAIL_OTP_DELIVERY_MODE", "smtp")
    monkeypatch.setattr(settings, "SMTP_HOST", "")
    monkeypatch.setattr(settings, "SMTP_USERNAME", "")
    monkeypatch.setattr(settings, "SMTP_PASSWORD", "")
    monkeypatch.setattr(settings, "OTP_FROM_EMAIL", "")

    with pytest.raises(ServiceUnavailableError, match="not configured"):
        otp_delivery_service.send_email_otp(
            email="buyer@example.com",
            role="user",
            otp_code="123456",
        )


def test_smtp_email_otp_sends_with_starttls_and_defaults_from_username(monkeypatch):
    monkeypatch.setattr(settings, "EMAIL_OTP_DELIVERY_MODE", "smtp")
    monkeypatch.setattr(settings, "SMTP_HOST", "smtp.gmail.com")
    monkeypatch.setattr(settings, "SMTP_PORT", 587)
    monkeypatch.setattr(settings, "SMTP_USE_SSL", False)
    monkeypatch.setattr(settings, "SMTP_USERNAME", "sender@example.com")
    monkeypatch.setattr(settings, "SMTP_PASSWORD", "app-password")
    monkeypatch.setattr(settings, "OTP_FROM_EMAIL", "")

    captured = {}

    class FakeSmtp:
        def __init__(self, host, port, timeout=None):
            captured["host"] = host
            captured["port"] = port
            captured["timeout"] = timeout
            captured["events"] = []

        def __enter__(self):
            return self

        def __exit__(self, exc_type, exc, tb):
            return False

        def ehlo(self):
            captured["events"].append("ehlo")

        def starttls(self):
            captured["events"].append("starttls")

        def login(self, username, password):
            captured["login"] = (username, password)

        def send_message(self, message):
            captured["from"] = message["From"]
            captured["to"] = message["To"]
            captured["subject"] = message["Subject"]
            captured["body"] = message.get_body(preferencelist=("plain",)).get_content()

    monkeypatch.setattr(otp_delivery_service.smtplib, "SMTP", FakeSmtp)

    otp_delivery_service.send_email_otp(
        email="buyer@example.com",
        role="user",
        otp_code="654321",
    )

    assert captured["host"] == "smtp.gmail.com"
    assert captured["port"] == 587
    assert captured["events"] == ["ehlo", "starttls", "ehlo"]
    assert captured["login"] == ("sender@example.com", "app-password")
    assert captured["from"] == "sender@example.com"
    assert captured["to"] == "buyer@example.com"
    assert "654321" in captured["body"]


def test_smtp_email_otp_sends_with_ssl_on_port_465(monkeypatch):
    monkeypatch.setattr(settings, "EMAIL_OTP_DELIVERY_MODE", "smtp")
    monkeypatch.setattr(settings, "SMTP_HOST", "smtp.example.com")
    monkeypatch.setattr(settings, "SMTP_PORT", 465)
    monkeypatch.setattr(settings, "SMTP_USE_SSL", False)
    monkeypatch.setattr(settings, "SMTP_USERNAME", "sender@example.com")
    monkeypatch.setattr(settings, "SMTP_PASSWORD", "app-password")
    monkeypatch.setattr(settings, "OTP_FROM_EMAIL", "no-reply@example.com")

    captured = {}

    class FakeSmtpSsl:
        def __init__(self, host, port, timeout=None):
            captured["host"] = host
            captured["port"] = port

        def __enter__(self):
            return self

        def __exit__(self, exc_type, exc, tb):
            return False

        def login(self, username, password):
            captured["login"] = (username, password)

        def send_message(self, message):
            captured["from"] = message["From"]
            captured["to"] = message["To"]

    monkeypatch.setattr(otp_delivery_service.smtplib, "SMTP_SSL", FakeSmtpSsl)

    otp_delivery_service.send_email_otp(
        email="supplier@example.com",
        role="supplier",
        otp_code="112233",
    )

    assert captured["host"] == "smtp.example.com"
    assert captured["port"] == 465
    assert captured["from"] == "no-reply@example.com"
    assert captured["to"] == "supplier@example.com"


def test_email_otp_rejects_role_conflict_and_consumed_otp(client, monkeypatch):
    monkeypatch.setattr(auth, "send_email_otp", lambda **kwargs: None)
    monkeypatch.setattr(auth, "IS_VERCEL_DEPLOYMENT", False)
    monkeypatch.setattr(settings, "OTP_EXPOSE_IN_RESPONSE", True)

    requested = client.post(
        "/api/auth/otp/email/request",
        json={"email": "conflict-check@example.com", "role": "supplier"},
    )
    assert requested.status_code == 200
    otp_code = requested.json()["otp"]

    verified = client.post(
        "/api/auth/otp/email/verify",
        json={"email": "conflict-check@example.com", "role": "supplier", "otp": otp_code},
    )
    assert verified.status_code == 200

    replayed = client.post(
        "/api/auth/otp/email/verify",
        json={"email": "conflict-check@example.com", "role": "supplier", "otp": otp_code},
    )
    assert replayed.status_code == 401

    wrong_role = client.post(
        "/api/auth/otp/email/request",
        json={"email": "conflict-check@example.com", "role": "user"},
    )
    assert wrong_role.status_code == 409


def test_email_otp_console_delivery_is_rejected_on_vercel(monkeypatch, caplog):
    monkeypatch.setattr(settings, "EMAIL_OTP_DELIVERY_MODE", "console")
    monkeypatch.setattr(otp_delivery_service, "IS_VERCEL_DEPLOYMENT", True)

    with pytest.raises(ServiceUnavailableError, match="not allowed in production"):
        otp_delivery_service.send_email_otp(
            email="buyer@example.com",
            role="user",
            otp_code="123456",
        )

    assert "123456" not in caplog.text


def test_email_otp_console_delivery_works_in_development(monkeypatch, caplog):
    caplog.set_level("INFO")
    monkeypatch.setattr(settings, "EMAIL_OTP_DELIVERY_MODE", "console")
    monkeypatch.setattr(settings, "APP_ENV", "development")
    monkeypatch.setattr(otp_delivery_service, "IS_VERCEL_DEPLOYMENT", False)

    otp_delivery_service.send_email_otp(
        email="buyer@example.com",
        role="user",
        otp_code="123456",
    )

    assert "123456" in caplog.text


def test_login_page_shows_role_selection_before_email_and_otp(client):
    response = client.get("/login")

    assert response.status_code == 200
    page = response.text
    assert page.index('id="otpRoleStep"') < page.index('id="otpContactStep"') < page.index('id="otpCodeStep"')
    assert 'id="otpRoleUser"' in page
    assert 'id="otpRoleSupplier"' in page
    assert 'id="otpRoleAdmin"' in page
    assert 'id="otpEmail" type="email"' in page
    assert 'id="otpSelectedRoleBadge"' in page
    assert 'id="otpSentEmailBadge"' in page
    assert 'id="otpCode"' in page


def test_legacy_login_page_shows_role_selection_before_email_and_otp(client, monkeypatch):
    monkeypatch.setattr(settings, "UI_MODE", "v1")
    response = client.get("/login")

    assert response.status_code == 200
    page = response.text
    assert page.index('id="otpRoleStep"') < page.index('id="otpContactStep"') < page.index('id="otpCodeStep"')
    assert 'id="otpEmail" type="email"' in page
    assert 'id="otpPhone"' not in page


def test_admin_otp_login_allowlist_and_role(client):
    otp_admin = client.post(
        "/api/auth/otp/request",
        json={"phone": "9000000001", "role": "admin", "name": "Owner Admin"},
    )
    assert otp_admin.status_code == 200
    admin_otp = otp_admin.json()["otp"]

    verify_admin = client.post(
        "/api/auth/otp/verify",
        json={"phone": "9000000001", "role": "admin", "otp": admin_otp},
    )
    assert verify_admin.status_code == 200
    admin_token = verify_admin.json()["access_token"]
    admin_me = client.get("/api/users/me", headers={"Authorization": f"Bearer {admin_token}"})
    assert admin_me.status_code == 200
    assert admin_me.json()["role"] == "admin"

    blocked_admin = client.post(
        "/api/auth/otp/request",
        json={"phone": "9000000999", "role": "admin", "name": "Blocked Admin"},
    )
    assert blocked_admin.status_code == 403


def test_vercel_admin_otp_response_never_exposes_code(client, monkeypatch):
    monkeypatch.setattr(auth, "IS_VERCEL_DEPLOYMENT", True)
    monkeypatch.setattr(settings, "OTP_EXPOSE_IN_RESPONSE", True)
    monkeypatch.setattr(auth, "send_otp", lambda **kwargs: None)

    response = client.post(
        "/api/auth/otp/request",
        json={"phone": "9000000101", "role": "user", "name": "Test User"},
    )

    assert response.status_code == 200
    assert "otp" not in response.json()


def test_vercel_console_otp_delivery_is_rejected_without_logging_code(monkeypatch, caplog):
    monkeypatch.setattr(otp_delivery_service, "IS_VERCEL_DEPLOYMENT", True)
    monkeypatch.setattr(settings, "OTP_DELIVERY_MODE", "console")

    with pytest.raises(ValidationError, match="not allowed in Vercel deployments"):
        otp_delivery_service.send_otp(phone="9000000101", role="user", otp_code="123456")

    assert "123456" not in caplog.text
