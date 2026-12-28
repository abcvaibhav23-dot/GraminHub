from conftest import otp_login, register_and_login


def test_admin_can_delete_supplier_by_id(client):
    supplier_token = register_and_login(
        client,
        name="Supplier Delete",
        email="supplier-delete@example.com",
        password="secret123",
        role="supplier",
    )
    profile = client.post(
        "/api/suppliers/profile",
        json={"business_name": "Delete Me Supplier", "phone": "9555555555", "address": "Delete Street"},
        headers={"Authorization": f"Bearer {supplier_token}"},
    )
    assert profile.status_code == 200
    supplier_id = profile.json()["id"]
    service = client.post(
        "/api/suppliers/services",
        json={"category_id": 1, "item_name": "Stone Chips", "price": 1300, "availability": "in stock"},
        headers={"Authorization": f"Bearer {supplier_token}"},
    )
    assert service.status_code == 200

    admin_token = register_and_login(
        client,
        name="Admin Delete Supplier",
        email="admin-delete-supplier@example.com",
        password="secret123",
        role="admin",
    )
    approve = client.post(
        f"/api/admin/suppliers/{supplier_id}/approve",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert approve.status_code == 200

    before_delete = client.get("/api/suppliers/search")
    assert any(row["id"] == supplier_id for row in before_delete.json())

    deleted = client.delete(
        f"/api/admin/suppliers/{supplier_id}",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert deleted.status_code == 200
    assert deleted.json()["message"] == "Supplier deleted"

    after_delete = client.get("/api/suppliers/search")
    assert all(row["id"] != supplier_id for row in after_delete.json())


def test_admin_can_delete_user_but_cannot_delete_self(client):
    user_token = register_and_login(
        client,
        name="Delete Target User",
        email="delete-target@example.com",
        password="secret123",
        role="user",
    )
    user_me = client.get("/api/users/me", headers={"Authorization": f"Bearer {user_token}"})
    assert user_me.status_code == 200
    target_user_id = user_me.json()["id"]

    admin_token = register_and_login(
        client,
        name="Admin Delete User",
        email="admin-delete-user@example.com",
        password="secret123",
        role="admin",
    )
    admin_me = client.get("/api/users/me", headers={"Authorization": f"Bearer {admin_token}"})
    assert admin_me.status_code == 200
    admin_id = admin_me.json()["id"]

    deleted = client.delete(
        f"/api/admin/users/{target_user_id}",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert deleted.status_code == 200
    assert deleted.json()["message"] == "User deleted"

    deleted_profile_access = client.get("/api/users/me", headers={"Authorization": f"Bearer {user_token}"})
    assert deleted_profile_access.status_code == 401

    self_delete = client.delete(
        f"/api/admin/users/{admin_id}",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert self_delete.status_code == 409
    assert self_delete.json()["detail"] == "Admin cannot delete own account"


def test_admin_can_manage_users_suppliers_and_items(client):
    admin_token = register_and_login(
        client,
        name="Admin Manage",
        email="admin-manage@example.com",
        password="secret123",
        role="admin",
    )

    create_user = client.post(
        "/api/admin/users",
        json={"name": "Managed Buyer", "phone": "9011111111", "role": "user"},
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert create_user.status_code == 200
    managed_user_id = create_user.json()["id"]

    block_user = client.post(
        f"/api/admin/users/{managed_user_id}/block",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert block_user.status_code == 200

    blocked_otp = client.post(
        "/api/auth/otp/request",
        json={"phone": "9011111111", "role": "user", "name": "Managed Buyer"},
    )
    assert blocked_otp.status_code == 403

    unblock_user = client.post(
        f"/api/admin/users/{managed_user_id}/unblock",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert unblock_user.status_code == 200

    unblocked_user_token = otp_login(client, phone="9011111111", role="user", name="Managed Buyer")
    unblocked_user_me = client.get("/api/users/me", headers={"Authorization": f"Bearer {unblocked_user_token}"})
    assert unblocked_user_me.status_code == 200

    create_supplier = client.post(
        "/api/admin/suppliers",
        json={
            "owner_name": "Managed Supplier Owner",
            "owner_phone": "9022222222",
            "business_name": "Managed Supplier Biz",
            "supplier_phone": "9033333333",
            "address": "Managed Address",
        },
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert create_supplier.status_code == 200
    supplier_id = create_supplier.json()["id"]
    assert create_supplier.json()["approved"] is True

    supplier_token = otp_login(client, phone="9022222222", role="supplier", name="Managed Supplier Owner")
    service = client.post(
        "/api/suppliers/services",
        json={"item_name": "Managed Item", "price": 2400, "availability": "available"},
        headers={"Authorization": f"Bearer {supplier_token}"},
    )
    assert service.status_code == 200
    service_id = service.json()["id"]

    delete_item = client.delete(
        f"/api/admin/services/{service_id}",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert delete_item.status_code == 200

    supplier_services = client.get(
        "/api/suppliers/me/services",
        headers={"Authorization": f"Bearer {supplier_token}"},
    )
    assert supplier_services.status_code == 200
    assert all(row["id"] != service_id for row in supplier_services.json())

    # Supplier exists and was admin-created with valid ID.
    search = client.get("/api/suppliers/search")
    assert search.status_code == 200
    assert all(row["id"] != supplier_id for row in search.json())  # hidden until at least one active item exists


def test_admin_category_activation_controls_supplier_listings(client):
    admin_token = register_and_login(
        client,
        name="Admin Category Manager",
        email="admin-category-manager@example.com",
        password="secret123",
        role="admin",
    )
    buyer_token = register_and_login(
        client,
        name="Buyer Category Guard",
        email="buyer-category-guard@example.com",
        password="secret123",
        role="user",
    )

    created = client.post(
        "/api/admin/categories",
        json={"name": "  Farm   Tools  "},
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert created.status_code == 200
    category = next(
        row
        for row in client.get("/api/suppliers/categories").json()
        if row["name"] == "Farm Tools"
    )
    category_id = category["id"]
    assert category["is_enabled"] is False

    forbidden_update = client.patch(
        f"/api/admin/categories/{category_id}",
        json={"is_enabled": True},
        headers={"Authorization": f"Bearer {buyer_token}"},
    )
    assert forbidden_update.status_code == 403

    supplier_token = register_and_login(
        client,
        name="Farm Tools Supplier",
        email="farm-tools-supplier@example.com",
        password="secret123",
        role="supplier",
    )
    profile = client.post(
        "/api/suppliers/profile",
        json={"business_name": "Farm Tools Shop", "phone": "9555550101", "address": "Farm Road"},
        headers={"Authorization": f"Bearer {supplier_token}"},
    )
    assert profile.status_code == 200

    disabled_service = client.post(
        "/api/suppliers/services",
        json={"category_id": category_id, "item_name": "Seed Drill"},
        headers={"Authorization": f"Bearer {supplier_token}"},
    )
    assert disabled_service.status_code == 400

    enabled_category = client.patch(
        f"/api/admin/categories/{category_id}",
        json={"is_enabled": True},
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert enabled_category.status_code == 200
    assert enabled_category.json()["is_enabled"] is True

    service = client.post(
        "/api/suppliers/services",
        json={"category_id": category_id, "item_name": "Seed Drill"},
        headers={"Authorization": f"Bearer {supplier_token}"},
    )
    assert service.status_code == 200
    service_id = service.json()["id"]

    supplier_id = profile.json()["id"]
    approved = client.post(
        f"/api/admin/suppliers/{supplier_id}/approve",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert approved.status_code == 200
    visible = client.get("/api/suppliers/search", params={"category_id": category_id})
    assert any(row["id"] == supplier_id for row in visible.json())

    disabled_category = client.patch(
        f"/api/admin/categories/{category_id}",
        json={"is_enabled": False},
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert disabled_category.status_code == 200
    hidden = client.get("/api/suppliers/search", params={"category_id": category_id})
    assert all(row["id"] != supplier_id for row in hidden.json())

    rejected_reassignment = client.put(
        f"/api/suppliers/services/{service_id}",
        json={"category_id": category_id},
        headers={"Authorization": f"Bearer {supplier_token}"},
    )
    assert rejected_reassignment.status_code == 400


def test_admin_can_list_add_edit_email_buyers_and_suppliers(client):
    admin_token = register_and_login(
        client,
        name="Admin Email Manager",
        email="admin-email-manager@example.com",
        password="secret123",
        role="admin",
    )
    headers = {"Authorization": f"Bearer {admin_token}"}
    admin_id = client.get("/api/users/me", headers=headers).json()["id"]

    # Create buyer by email only (no phone required).
    created_buyer = client.post(
        "/api/admin/users",
        json={"name": "Email Buyer", "email": "email-buyer-admin@example.com", "role": "user"},
        headers=headers,
    )
    assert created_buyer.status_code == 200
    buyer_id = created_buyer.json()["id"]
    assert created_buyer.json()["email"] == "email-buyer-admin@example.com"
    assert created_buyer.json()["phone"] is None

    # Admin sees buyer in GET /api/admin/users.
    users = client.get("/api/admin/users", headers=headers).json()
    assert any(u["id"] == buyer_id and u["email"] == "email-buyer-admin@example.com" for u in users)

    # Admin can edit buyer name/email/phone/role.
    edited_buyer = client.patch(
        f"/api/admin/users/{buyer_id}",
        json={
            "name": "Updated Buyer",
            "email": "updated-buyer@example.com",
            "phone": "9876501234",
            "role": "supplier",
        },
        headers=headers,
    )
    assert edited_buyer.status_code == 200
    assert edited_buyer.json()["name"] == "Updated Buyer"
    assert edited_buyer.json()["email"] == "updated-buyer@example.com"
    assert edited_buyer.json()["phone"] == "919876501234"
    assert edited_buyer.json()["role"] == "supplier"

    # Admin cannot demote own account.
    demote_self = client.patch(
        f"/api/admin/users/{admin_id}",
        json={"role": "user"},
        headers=headers,
    )
    assert demote_self.status_code == 409

    # Create approved supplier using owner email only.
    created_supplier = client.post(
        "/api/admin/suppliers",
        json={
            "owner_name": "Email Supplier Owner",
            "owner_email": "email-supplier-owner@example.com",
            "business_name": "Email Supply Co",
            "supplier_phone": "9811112222",
            "address": "Station Road Rampur",
        },
        headers=headers,
    )
    assert created_supplier.status_code == 200
    supplier_id = created_supplier.json()["id"]
    assert created_supplier.json()["approved"] is True

    # Admin lists all suppliers with owner info.
    all_suppliers = client.get("/api/admin/suppliers", headers=headers).json()
    sup_row = next(row for row in all_suppliers if row["id"] == supplier_id)
    assert sup_row["owner_email"] == "email-supplier-owner@example.com"
    assert sup_row["business_name"] == "Email Supply Co"

    # Admin edits supplier business details.
    edited_supplier = client.patch(
        f"/api/admin/suppliers/{supplier_id}",
        json={
            "business_name": "Updated Supply Co",
            "phone": "9822223333",
            "address": "Market Road Rampur",
            "blocked": True,
        },
        headers=headers,
    )
    assert edited_supplier.status_code == 200
    assert edited_supplier.json()["business_name"] == "Updated Supply Co"
    assert edited_supplier.json()["phone"] == "919822223333"
    assert edited_supplier.json()["blocked"] is True

    # Dashboard & login templates expose expected tabs and clickable step buttons.
    admin_html = client.get("/admin-dashboard").text
    for marker in ("admin-data-accounts", "admin-data-suppliers", "adminUserList", "adminSupplierList", "adminBookingList"):
        assert marker in admin_html, f"missing {marker}"

    login_html = client.get("/login").text
    for marker in ("goToOtpStep(1)", "goToOtpStep(2)", "goToOtpStep(3)"):
        assert marker in login_html, f"missing {marker}"


def test_deleting_buyer_and_supplier_cleans_up_related_db_records(client):
    admin_token = register_and_login(
        client,
        name="Cascade Admin",
        email="cascade-admin@example.com",
        password="secret123",
        role="admin",
    )
    buyer_token = register_and_login(
        client,
        name="Cascade Buyer",
        email="cascade-buyer@example.com",
        password="secret123",
        role="user",
    )
    supplier_token = register_and_login(
        client,
        name="Cascade Supplier",
        email="cascade-supplier@example.com",
        password="secret123",
        role="supplier",
    )
    admin_headers = {"Authorization": f"Bearer {admin_token}"}
    buyer_headers = {"Authorization": f"Bearer {buyer_token}"}
    sup_headers = {"Authorization": f"Bearer {supplier_token}"}

    buyer_id = client.get("/api/users/me", headers=buyer_headers).json()["id"]
    sup_id = client.post(
        "/api/suppliers/profile",
        json={"business_name": "Cascade Biz", "phone": "9666660101", "address": "Cascade Road"},
        headers=sup_headers,
    ).json()["id"]
    svc_id = client.post(
        "/api/suppliers/services",
        json={"category_id": 1, "item_name": "Cascade Item", "price": 500, "availability": "available"},
        headers=sup_headers,
    ).json()["id"]
    assert client.post(f"/api/admin/suppliers/{sup_id}/approve", headers=admin_headers).status_code == 200

    booking_id = client.post(
        "/api/bookings",
        json={"supplier_id": sup_id, "description": "Cascade booking test"},
        headers=buyer_headers,
    ).json()["id"]
    assert client.post(f"/api/suppliers/{sup_id}/call", headers=buyer_headers).status_code == 200
    assert client.post(
        f"/api/suppliers/{sup_id}/reviews",
        json={"supplier_id": sup_id, "rating": 5, "comment": "Great cascade test supplier"},
        headers=buyer_headers,
    ).status_code == 200
    req_id = client.post(
        "/api/requirements",
        json={"requirement_text": "Cascade buyer requirement"},
        headers=buyer_headers,
    ).json()["id"]

    # Deleting buyer removes their bookings cleanly and keeps requirement unlinked (not 500).
    assert client.delete(f"/api/admin/users/{buyer_id}", headers=admin_headers).status_code == 200
    assert all(b["id"] != booking_id for b in client.get("/api/admin/bookings", headers=admin_headers).json())
    assert any(r["id"] == req_id for r in client.get("/api/admin/requirements", headers=admin_headers).json())

    # Deleting supplier removes supplier + service + dependent rows cleanly.
    assert client.delete(f"/api/admin/suppliers/{sup_id}", headers=admin_headers).status_code == 200
    assert all(s["id"] != sup_id for s in client.get("/api/admin/suppliers", headers=admin_headers).json())
    assert all(s["id"] != sup_id for s in client.get("/api/suppliers/search").json())
    assert client.delete(f"/api/admin/services/{svc_id}", headers=admin_headers).status_code == 404


def test_clearing_optional_fields_persists_null_in_db(client):
    buyer1 = register_and_login(
        client, name="Clear One", email="clear-one@example.com", password="secret123", role="user"
    )
    buyer2 = register_and_login(
        client, name="Clear Two", email="clear-two@example.com", password="secret123", role="user"
    )
    h1 = {"Authorization": f"Bearer {buyer1}"}
    h2 = {"Authorization": f"Bearer {buyer2}"}

    # Both buyers can clear their phone without triggering duplicate "" conflicts.
    assert client.put("/api/users/me", json={"phone": ""}, headers=h1).json()["phone"] is None
    assert client.put("/api/users/me", json={"phone": ""}, headers=h2).json()["phone"] is None
    assert client.put("/api/users/me", json={"phone": "123"}, headers=h1).status_code == 400

    # Supplier can clear optional item_details / photo_url_1.
    sup = register_and_login(
        client, name="Clear Supplier", email="clear-sup@example.com", password="secret123", role="supplier"
    )
    sh = {"Authorization": f"Bearer {sup}"}
    assert client.post(
        "/api/suppliers/profile",
        json={"business_name": "Clear Biz", "phone": "9777770101", "address": "Clear Lane"},
        headers=sh,
    ).status_code == 200
    svc_id = client.post(
        "/api/suppliers/services",
        json={
            "category_id": 1,
            "item_name": "Cement",
            "item_details": "50kg bag",
            "photo_url_1": "https://example.com/cement.jpg",
        },
        headers=sh,
    ).json()["id"]
    updated = client.put(
        f"/api/suppliers/services/{svc_id}",
        json={"item_details": "", "photo_url_1": ""},
        headers=sh,
    )
    assert updated.status_code == 200
    assert updated.json()["item_details"] is None
    assert updated.json()["photo_url_1"] is None
