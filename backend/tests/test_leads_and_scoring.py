from decimal import Decimal
from fastapi.testclient import TestClient

from app.services.lead_scoring import score_lead


def test_rule_based_lead_scoring_tiers() -> None:
    hot = score_lead(
        email="buyer@example.com",
        phone="+1-555-234-5678",
        preferred_location="Downtown Miami",
        budget=Decimal("850000"),
        property_type="apartment",
        bedrooms=3,
        additional_requirements="Pre-approved mortgage ready, looking to schedule a viewing immediately.",
    )
    assert hot.status == "HOT"
    assert hot.score >= 70
    assert hot.breakdown["method"] == "transparent_rule_based_v1"

    warm = score_lead(
        email="curious@example.com",
        phone=None,
        preferred_location="Austin, TX",
        budget=Decimal("500000"),
        property_type=None,
        bedrooms=None,
        additional_requirements="Comparing options",
    )
    assert warm.status == "WARM"
    assert 40 <= warm.score < 70

    cold = score_lead(
        email=None,
        phone=None,
        preferred_location="Chicago",
        budget=None,
        property_type=None,
        bedrooms=None,
        additional_requirements="Just looking",
    )
    assert cold.status == "COLD"
    assert cold.score < 40


def test_lead_crud_and_filtering(client: TestClient, admin_headers: dict[str, str]) -> None:
    # Public lead capture
    hot_resp = client.post(
        "/api/leads",
        json={
            "full_name": "Jordan Taylor",
            "email": "jordan@example.com",
            "phone": "+1-305-555-0188",
            "preferred_location": "Miami, FL",
            "budget": 900000,
            "property_type": "penthouse",
            "bedrooms": 3,
            "additional_requirements": "Cash buyer ready to purchase and schedule viewing this month.",
            "source_channel": "embed_widget",
        },
    )
    assert hot_resp.status_code == 201
    hot_lead = hot_resp.json()
    assert hot_lead["qualification_status"] == "HOT"
    assert hot_lead["lead_score"] >= 70

    cold_resp = client.post(
        "/api/leads",
        json={
            "full_name": "Alex Morgan",
            "additional_requirements": "Browsing",
        },
    )
    assert cold_resp.status_code == 201
    assert cold_resp.json()["qualification_status"] == "COLD"

    # Filter HOT leads
    list_hot = client.get("/api/leads?qualification_status=HOT", headers=admin_headers)
    assert list_hot.status_code == 200
    assert list_hot.json()["total"] == 1
    assert list_hot.json()["items"][0]["full_name"] == "Jordan Taylor"

    # Update stage
    patch_resp = client.patch(
        f"/api/leads/{hot_lead['id']}",
        headers=admin_headers,
        json={"pipeline_stage": "viewing_scheduled"},
    )
    assert patch_resp.status_code == 200
    assert patch_resp.json()["pipeline_stage"] == "viewing_scheduled"

    # Delete lead
    del_resp = client.delete(f"/api/leads/{hot_lead['id']}", headers=admin_headers)
    assert del_resp.status_code == 204
