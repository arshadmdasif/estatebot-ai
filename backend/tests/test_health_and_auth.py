from fastapi.testclient import TestClient


def test_health_endpoint(client: TestClient) -> None:
    resp = client.get("/api/health")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "ok"
    assert data["database"] == "connected"
    assert data["pgvector_enabled"] is True
    assert data["groq_configured"] is False


def test_admin_login_and_protected_routes(client: TestClient) -> None:
    # Unauthenticated requests to admin endpoints must fail
    assert client.get("/api/auth/me").status_code == 401
    assert client.get("/api/leads").status_code == 401
    assert client.get("/api/dashboard/overview").status_code == 401
    assert client.get("/api/knowledge").status_code == 401
    assert client.get("/api/settings").status_code == 401

    # Wrong password rejected
    bad = client.post(
        "/api/auth/login",
        json={"email": "admin@estatebot.ai", "password": "wrong-password"},
    )
    assert bad.status_code == 401

    # Valid login succeeds
    ok = client.post(
        "/api/auth/login",
        json={"email": "admin@estatebot.ai", "password": "TestPassword123!"},
    )
    assert ok.status_code == 200
    payload = ok.json()
    assert payload["token_type"] == "bearer"
    assert payload["user"]["email"] == "admin@estatebot.ai"

    headers = {"Authorization": f"Bearer {payload['access_token']}"}
    me = client.get("/api/auth/me", headers=headers)
    assert me.status_code == 200
    assert me.json()["full_name"] == "Test Admin"
