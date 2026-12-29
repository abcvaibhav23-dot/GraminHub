from app.api.requirements import guest_requirement_locks
from conftest import register_and_login


def test_buyer_requirement_moderation_and_supplier_visibility(client):
    buyer_token = register_and_login(
        client,
        name="Requirement Buyer",
        email="requirement-buyer@example.com",
        password="secret123",
        role="user",
    )
    other_buyer_token = register_and_login(
        client,
        name="Other Requirement Buyer",
        email="other-requirement-buyer@example.com",
        password="secret123",
        role="user",
    )
    supplier_token = register_and_login(
        client,
        name="Requirement Supplier",
        email="requirement-supplier@example.com",
        password="secret123",
        role="supplier",
    )
    admin_token = register_and_login(
        client,
        name="Requirement Admin",
        email="requirement-admin@example.com",
        password="secret123",
        role="admin",
    )
    buyer_headers = {"Authorization": f"Bearer {buyer_token}"}
    other_buyer_headers = {"Authorization": f"Bearer {other_buyer_token}"}
    supplier_headers = {"Authorization": f"Bearer {supplier_token}"}
    admin_headers = {"Authorization": f"Bearer {admin_token}"}

    profile = client.post(
        "/api/suppliers/profile",
        json={"business_name": "Requirement Supplier Shop", "phone": "9555550201", "address": "Main Road"},
        headers=supplier_headers,
    )
    assert profile.status_code == 200

    created = client.post(
        "/api/requirements",
        json={
            "category_id": 1,
            "requirement_text": "Need 20 bags of cement",
            "location": "Rampur",
            "contact_opt_in": True,
            "allow_call": True,
            "allow_whatsapp": False,
            "contact_name": "Requirement Buyer",
            "contact_phone": "9123456789",
        },
        headers=buyer_headers,
    )
    assert created.status_code == 200
    lead_id = created.json()["id"]
    assert created.json()["status"] == "pending"
    assert created.json()["contact_phone"] == "919123456789"

    mine = client.get("/api/requirements/mine", headers=buyer_headers)
    other_mine = client.get("/api/requirements/mine", headers=other_buyer_headers)
    assert [lead["id"] for lead in mine.json()] == [lead_id]
    assert other_mine.json() == []

    unauthorized_delete = client.delete(
        f"/api/requirements/{lead_id}",
        headers=other_buyer_headers,
    )
    assert unauthorized_delete.status_code == 404

    pending_for_supplier = client.get("/api/requirements/supplier-leads", headers=supplier_headers)
    assert pending_for_supplier.status_code == 403

    admin_queue = client.get("/api/admin/requirements", headers=admin_headers)
    assert any(lead["id"] == lead_id and lead["status"] == "pending" for lead in admin_queue.json())
    forbidden_update = client.patch(
        f"/api/admin/requirements/{lead_id}",
        json={"status": "approved"},
        headers=buyer_headers,
    )
    assert forbidden_update.status_code == 403

    approved = client.patch(
        f"/api/admin/requirements/{lead_id}",
        json={"status": "approved"},
        headers=admin_headers,
    )
    assert approved.status_code == 200
    assert approved.json()["status"] == "approved"

    supplier_approval = client.post(
        f"/api/admin/suppliers/{profile.json()['id']}/approve",
        headers=admin_headers,
    )
    assert supplier_approval.status_code == 200
    supplier_leads = client.get("/api/requirements/supplier-leads", headers=supplier_headers)
    visible_lead = next(lead for lead in supplier_leads.json() if lead["id"] == lead_id)
    assert visible_lead["status"] == "approved"
    assert visible_lead["contact_opt_in"] is True
    assert visible_lead["contact_phone"] is None

    deleted = client.delete(f"/api/requirements/{lead_id}", headers=buyer_headers)
    assert deleted.status_code == 200
    assert client.get("/api/requirements/mine", headers=buyer_headers).json() == []
    assert all(lead["id"] != lead_id for lead in client.get(
        "/api/requirements/supplier-leads", headers=supplier_headers
    ).json())


def test_admin_can_reject_and_delete_requirement(client):
    buyer_token = register_and_login(
        client,
        name="Requirement Delete Buyer",
        email="requirement-delete-buyer@example.com",
        password="secret123",
        role="user",
    )
    admin_token = register_and_login(
        client,
        name="Requirement Delete Admin",
        email="requirement-delete-admin@example.com",
        password="secret123",
        role="admin",
    )
    buyer_headers = {"Authorization": f"Bearer {buyer_token}"}
    admin_headers = {"Authorization": f"Bearer {admin_token}"}
    created = client.post(
        "/api/requirements",
        json={"requirement_text": "Need a tractor for field work"},
        headers=buyer_headers,
    )
    assert created.status_code == 200
    lead_id = created.json()["id"]

    rejected = client.patch(
        f"/api/admin/requirements/{lead_id}",
        json={"status": "rejected"},
        headers=admin_headers,
    )
    assert rejected.status_code == 200
    assert rejected.json()["status"] == "rejected"

    deleted = client.delete(f"/api/admin/requirements/{lead_id}", headers=admin_headers)
    assert deleted.status_code == 200
    assert deleted.json()["message"] == "Requirement deleted"
    assert all(lead["id"] != lead_id for lead in client.get(
        "/api/admin/requirements", headers=admin_headers
    ).json())


def test_guest_requirement_requires_contact_consent_for_phone_storage(client):
    guest_requirement_locks.clear()
    invalid = client.post(
        "/api/requirements/guest",
        json={
            "requirement_text": "Need farm tools",
            "guest_name": "Guest Buyer",
            "contact_opt_in": True,
        },
    )
    assert invalid.status_code == 422

    guest_requirement_locks.clear()
    created = client.post(
        "/api/requirements/guest",
        json={
            "requirement_text": "Need farm tools",
            "guest_name": "Guest Buyer",
            "guest_phone": "9123456789",
            "contact_opt_in": False,
        },
    )
    assert created.status_code == 200
    assert created.json()["contact_opt_in"] is False
    assert created.json()["contact_phone"] is None


def test_requirement_validation_and_guest_cooldown_behavior(client):
    guest_requirement_locks.clear()

    # Invalid phone fails validation without locking the guest out for 120s.
    bad_phone = client.post(
        "/api/requirements/guest",
        json={
            "requirement_text": "Need cement bags",
            "guest_name": "Guest Buyer",
            "guest_phone": "       ",
            "contact_opt_in": True,
        },
    )
    assert bad_phone.status_code == 400

    blank_text = client.post(
        "/api/requirements/guest",
        json={
            "requirement_text": "   ",
            "guest_name": "Guest Buyer",
        },
    )
    assert blank_text.status_code == 400

    bad_category = client.post(
        "/api/requirements/guest",
        json={
            "category_id": 999999,
            "requirement_text": "Need cement bags",
            "guest_name": "Guest Buyer",
        },
    )
    assert bad_category.status_code == 400

    # Immediate valid retry succeeds because previous failures did not set cooldown.
    ok = client.post(
        "/api/requirements/guest",
        json={
            "requirement_text": "Need cement bags",
            "guest_name": "Guest Buyer",
            "guest_phone": "9123456789",
            "contact_opt_in": True,
        },
    )
    assert ok.status_code == 200

    # Second submission right after success hits cooldown.
    rate_limited = client.post(
        "/api/requirements/guest",
        json={
            "requirement_text": "Need more cement bags",
            "guest_name": "Guest Buyer",
        },
    )
    assert rate_limited.status_code == 429
