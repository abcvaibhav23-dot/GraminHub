"""Focused tests for WhatsApp-based supplier registration and self-registration UI."""
from __future__ import annotations

from urllib.parse import parse_qs, urlparse

from app.main import templates
from app.tests.conftest import otp_login
from app.services.site_setting_service import (
    SUPPLIER_WHATSAPP_REGISTER_MESSAGE,
    build_supplier_whatsapp_register_url,
    normalize_whatsapp_phone,
)


EXPECTED_HINDI_MESSAGE = (
    "नमस्ते GraminHub टीम,\n\n"
    "मुझे अपनी दुकान GraminHub पर जोड़नी है।\n\n"
    "दुकान का नाम:\n"
    "गांव:\n"
    "क्या सामान/सेवाएं उपलब्ध हैं:\n\n"
    "कृपया मेरी दुकान जोड़ने में मदद करें।"
)


def test_whatsapp_register_url_builder_and_normalization():
    assert SUPPLIER_WHATSAPP_REGISTER_MESSAGE == EXPECTED_HINDI_MESSAGE
    assert normalize_whatsapp_phone("9876543210") == "919876543210"
    assert normalize_whatsapp_phone("+91-98765-43210") == "919876543210"

    assert build_supplier_whatsapp_register_url("") == ""
    assert build_supplier_whatsapp_register_url("12345") == ""
    assert build_supplier_whatsapp_register_url("   ") == ""

    url = build_supplier_whatsapp_register_url("+91-9876543210")
    parsed = urlparse(url)
    assert parsed.scheme == "https"
    assert parsed.netloc == "wa.me"
    assert parsed.path == "/919876543210"
    assert parse_qs(parsed.query)["text"] == [EXPECTED_HINDI_MESSAGE]


def test_whatsapp_cta_pages_render_required_elements(client):
    for path in ("/", "/v2", "/register", "/v2/register"):
        resp = client.get(path)
        assert resp.status_code == 200, path
        html = resp.text

        assert "फॉर्म भरना नहीं आता? कोई बात नहीं!" in html
        assert "WhatsApp पर अपनी दुकान जोड़ें" in html
        assert (
            "बस अपनी दुकान का नाम, गांव और सामान की जानकारी WhatsApp पर भेजें।"
            " हमारी टीम आपकी दुकान GraminHub पर जोड़ने में मदद करेगी।"
        ) in html
        assert "WhatsApp पर दुकान जोड़ें" in html
        assert 'fill="#25D366"' in html
        assert "min-h-[52px]" in html
        assert "data-gh-wa-register-btn" in html
        assert "data-gh-wa-register-fallback" in html
        assert "copySupplierWhatsappMessage(this)" in html
        assert "वेरिफिकेशन पूरा होने के बाद ही आपकी दुकान GraminHub पर प्रकाशित की जाएगी" in html
        assert "सिर्फ लिस्टिंग नहीं — WhatsApp से ग्राहक भी पाएं" in html
        assert "मैन्युअल अनुमोदित" in html
        assert "opt-in" in html


def test_v2_register_contains_self_registration_and_legacy_account_form(client):
    resp = client.get("/v2/register")
    assert resp.status_code == 200
    html = resp.text

    for element_id in (
        "selfRegPhone",
        "selfRegOtpCode",
        "selfRegShopName",
        "selfRegVillage",
        "selfRegCategoryTiles",
        "selfRegItemName",
        "selfRegPhotoFile",
        "selfRegPrice",
        "selfRegPriceUnit",
        "regName",
        "regEmail",
        "regPhone",
        "regPassword",
        "regRole",
    ):
        assert f'id="{element_id}"' in html


def test_whatsapp_cta_hides_link_when_number_unconfigured():
    template = templates.env.get_template("partials/whatsapp_supplier_cta.html")
    html = template.render(
        supplier_whatsapp_register_url="",
        public_support_phone="",
        public_support_email="",
    )

    assert "https://wa.me/" not in html
    assert 'aria-disabled="true"' in html
    assert 'data-gh-wa-register-btn' in html
    assert 'class="gh-wa-primary-btn hidden' in html
    assert 'data-gh-wa-register-unavailable class=" rounded-2xl' in html
    assert "6362272078" not in html


def test_admin_clearing_whatsapp_number_persists_empty(client):
    admin_token = otp_login(client, role="admin", phone="9000000001", name="Admin Settings E2E")
    headers = {"Authorization": f"Bearer {admin_token}"}

    set_resp = client.put(
        "/api/admin/site-settings",
        headers=headers,
        json={"public_support_whatsapp": "+91-9811122233"},
    )
    assert set_resp.status_code == 200
    assert client.get("/api/public/site-settings").json()["public_support_whatsapp"] == "+91-9811122233"

    clear_resp = client.put(
        "/api/admin/site-settings",
        headers=headers,
        json={"public_support_whatsapp": ""},
    )
    assert clear_resp.status_code == 200
    assert client.get("/api/public/site-settings").json()["public_support_whatsapp"] == ""

