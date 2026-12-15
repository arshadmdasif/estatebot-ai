from fastapi.testclient import TestClient


def test_property_crud_lifecycle(client: TestClient, admin_headers: dict[str, str]) -> None:
    # Public create must be rejected
    unauth = client.post(
        "/api/properties",
        json={
            "title": "Unauthorized Villa",
            "description": "Should not be allowed without admin JWT.",
            "property_type": "villa",
            "location": "Austin, TX",
            "price": 850000,
            "bedrooms": 3,
            "bathrooms": 2.5,
            "area_sqft": 2100,
            "availability_status": "available",
            "features": ["Pool"],
        },
    )
    assert unauth.status_code == 401

    # Create property as admin
    create_resp = client.post(
        "/api/properties",
        headers=admin_headers,
        json={
            "title": "Marina Bay 3BR Residence",
            "description": "Bright waterfront apartment with panoramic sunset views and private balcony.",
            "property_type": "apartment",
            "location": "Miami, FL",
            "price": 790000,
            "bedrooms": 3,
            "bathrooms": 2.5,
            "area_sqft": 1650,
            "availability_status": "available",
            "features": ["Balcony", "Gym", "Concierge"],
        },
    )
    assert create_resp.status_code == 201
    prop = create_resp.json()
    prop_id = prop["id"]
    assert prop["title"] == "Marina Bay 3BR Residence"
    assert prop["bedrooms"] == 3

    # List & filter
    list_resp = client.get("/api/properties?property_type=apartment&search=Miami")
    assert list_resp.status_code == 200
    assert list_resp.json()["total"] == 1

    # Update
    patch_resp = client.patch(
        f"/api/properties/{prop_id}",
        headers=admin_headers,
        json={"availability_status": "reserved", "price": 775000},
    )
    assert patch_resp.status_code == 200
    assert patch_resp.json()["availability_status"] == "reserved"
    assert float(patch_resp.json()["price"]) == 775000.0

    # Delete
    del_resp = client.delete(f"/api/properties/{prop_id}", headers=admin_headers)
    assert del_resp.status_code == 204
    assert client.get(f"/api/properties/{prop_id}").status_code == 404
