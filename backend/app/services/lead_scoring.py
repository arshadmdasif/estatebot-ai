from dataclasses import dataclass
from decimal import Decimal
import re
from typing import Any, Dict, List, Optional


HIGH_INTENT_KEYWORDS = [
    "buy",
    "purchase",
    "mortgage",
    "pre-approved",
    "preapproved",
    "viewing",
    "tour",
    "schedule",
    "visit",
    "ready",
    "move-in",
    "move in",
    "urgent",
    "cash",
    "this month",
    "immediately",
    "asap",
    "closing",
    "offer",
]


@dataclass
class LeadScoringResult:
    score: int
    status: str  # HOT | WARM | COLD
    breakdown: Dict[str, Any]


def score_lead(
    email: Optional[str] = None,
    phone: Optional[str] = None,
    preferred_location: Optional[str] = None,
    budget: Optional[Decimal] = None,
    property_type: Optional[str] = None,
    bedrooms: Optional[int] = None,
    additional_requirements: Optional[str] = None,
) -> LeadScoringResult:
    """
    Transparent, deterministic rule-based lead qualification.
    Scores range from 0 to 100 across four explicit dimensions:
      - Contactability (up to 25 pts)
      - Requirement Clarity (up to 35 pts)
      - Budget Readiness (up to 25 pts)
      - Purchase Intent Signals (up to 15 pts)
    Thresholds:
      - HOT: >= 70
      - WARM: 40 - 69
      - COLD: < 40
    """
    rules: List[Dict[str, Any]] = []
    total = 0

    # 1. Contactability (25 max)
    has_email = bool(email and email.strip())
    has_phone = bool(phone and len(re.sub(r"\D", "", phone)) >= 7)

    email_pts = 15 if has_email else 0
    total += email_pts
    rules.append(
        {
            "rule": "Valid Email Provided",
            "points": email_pts,
            "max_points": 15,
            "matched": has_email,
        }
    )

    phone_pts = 10 if has_phone else 0
    total += phone_pts
    rules.append(
        {
            "rule": "Phone Number Provided",
            "points": phone_pts,
            "max_points": 10,
            "matched": has_phone,
        }
    )

    # 2. Requirement Clarity (35 max)
    has_location = bool(preferred_location and preferred_location.strip())
    loc_pts = 10 if has_location else 0
    total += loc_pts
    rules.append(
        {
            "rule": "Preferred Location Specified",
            "points": loc_pts,
            "max_points": 10,
            "matched": has_location,
        }
    )

    has_type = bool(property_type and property_type.strip())
    type_pts = 10 if has_type else 0
    total += type_pts
    rules.append(
        {
            "rule": "Property Type Specified",
            "points": type_pts,
            "max_points": 10,
            "matched": has_type,
        }
    )

    has_bedrooms = bedrooms is not None and bedrooms >= 0
    bed_pts = 10 if has_bedrooms else 0
    total += bed_pts
    rules.append(
        {
            "rule": "Bedroom Count Specified",
            "points": bed_pts,
            "max_points": 10,
            "matched": has_bedrooms,
        }
    )

    req_text = (additional_requirements or "").strip()
    has_detail = len(req_text) >= 20
    detail_pts = 5 if has_detail else 0
    total += detail_pts
    rules.append(
        {
            "rule": "Detailed Requirements (>= 20 chars)",
            "points": detail_pts,
            "max_points": 5,
            "matched": has_detail,
        }
    )

    # 3. Budget Readiness (25 max)
    budget_val = float(budget) if budget is not None else 0.0
    if budget_val >= 100000:
        budget_pts = 25
        budget_label = "Realistic Purchase Budget (>= $100,000)"
    elif budget_val >= 25000:
        budget_pts = 15
        budget_label = "Moderate / Deposit Budget ($25,000 - $99,999)"
    elif budget_val > 0:
        budget_pts = 5
        budget_label = "Initial Budget Provided (< $25,000)"
    else:
        budget_pts = 0
        budget_label = "Budget Provided"

    total += budget_pts
    rules.append(
        {
            "rule": budget_label,
            "points": budget_pts,
            "max_points": 25,
            "matched": budget_pts > 0,
        }
    )

    # 4. Purchase Intent Signals (15 max)
    lower_req = req_text.lower()
    matched_signals = [kw for kw in HIGH_INTENT_KEYWORDS if kw in lower_req]
    if len(matched_signals) >= 2:
        intent_pts = 15
    elif len(matched_signals) == 1:
        intent_pts = 8
    else:
        intent_pts = 0

    total += intent_pts
    rules.append(
        {
            "rule": "High-Intent Timeline / Action Keywords",
            "points": intent_pts,
            "max_points": 15,
            "matched": intent_pts > 0,
            "signals": matched_signals,
        }
    )

    if total >= 70:
        status = "HOT"
        summary = "High purchase intent with clear property criteria and realistic budget."
    elif total >= 40:
        status = "WARM"
        summary = "Interested buyer still refining preferences or missing some qualification details."
    else:
        status = "COLD"
        summary = "Early-stage inquiry with limited contact or requirement details."

    breakdown = {
        "method": "transparent_rule_based_v1",
        "total_score": total,
        "max_score": 100,
        "status": status,
        "summary": summary,
        "thresholds": {"HOT": ">= 70", "WARM": "40 - 69", "COLD": "< 40"},
        "rules": rules,
    }
    return LeadScoringResult(score=total, status=status, breakdown=breakdown)
