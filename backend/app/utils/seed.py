import logging
from decimal import Decimal
from pathlib import Path
import uuid

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.security import hash_password
from app.db.session import SessionLocal
from app.models.admin import AdminUser
from app.models.conversation import Conversation, Message
from app.models.knowledge import KnowledgeDocument
from app.models.lead import Lead
from app.models.property import Property
from app.services.knowledge_service import KnowledgeService
from app.services.lead_scoring import score_lead

logger = logging.getLogger(__name__)

DEMO_PROPERTIES = [
    {
        "title": "[DEMO] Biscayne Bay Glass Penthouse",
        "description": "Panoramic waterfront penthouse featuring floor-to-ceiling impact glass, private wrap-around sky terrace, Italian chef's kitchen, smart home automation, and two dedicated EV parking bays.",
        "property_type": "penthouse",
        "location": "Downtown Miami, FL",
        "price": Decimal("2450000.00"),
        "currency": "USD",
        "bedrooms": 4,
        "bathrooms": Decimal("4.5"),
        "area_sqft": 3420,
        "availability_status": "available",
        "image_url": "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1000&q=80",
        "features": ["Waterfront View", "Private Terrace", "Concierge", "EV Charging", "Rooftop Pool"],
        "is_demo": True,
    },
    {
        "title": "[DEMO] Oakridge Modern Courtyard Villa",
        "description": "Architectural single-family villa built around a heated saltwater courtyard pool. Includes double-height living area, custom white oak millwork, detached guest casita, and solar backup.",
        "property_type": "villa",
        "location": "Austin, TX",
        "price": Decimal("1380000.00"),
        "currency": "USD",
        "bedrooms": 4,
        "bathrooms": Decimal("3.5"),
        "area_sqft": 3150,
        "availability_status": "available",
        "image_url": "https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=1000&q=80",
        "features": ["Saltwater Pool", "Guest Casita", "Solar Ready", "Smart Thermostat", "3-Car Garage"],
        "is_demo": True,
    },
    {
        "title": "[DEMO] Emerald Harbor 2-Bed Luxury Apartment",
        "description": "Bright corner residence steps from the waterfront promenade. Features quartz waterfall island, private balcony, acoustic triple-pane windows, and residents-only coworking lounge.",
        "property_type": "apartment",
        "location": "Seattle, WA",
        "price": Decimal("745000.00"),
        "currency": "USD",
        "bedrooms": 2,
        "bathrooms": Decimal("2.0"),
        "area_sqft": 1240,
        "availability_status": "available",
        "image_url": "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1000&q=80",
        "features": ["Harbor View", "Balcony", "Fitness Center", "Coworking Lounge", "Pet Friendly"],
        "is_demo": True,
    },
    {
        "title": "[DEMO] Pacific Crest Coastal Townhouse",
        "description": "Three-level contemporary townhouse 10 minutes from Torrey Pines. Offers private rooftop deck with ocean breeze, attached 2-car garage, and direct trail access.",
        "property_type": "townhouse",
        "location": "San Diego, CA",
        "price": Decimal("985000.00"),
        "currency": "USD",
        "bedrooms": 3,
        "bathrooms": Decimal("2.5"),
        "area_sqft": 1980,
        "availability_status": "available",
        "image_url": "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1000&q=80",
        "features": ["Rooftop Deck", "2-Car Garage", "Quartz Counters", "Walkable Neighborhood"],
        "is_demo": True,
    },
    {
        "title": "[DEMO] Midtown Artisan Loft Studio",
        "description": "Sleek open-concept studio ideal for young professionals or pied-a-terre investors. Exposed brick accents, 12-foot ceilings, custom Murphy cabinetry, and 24/7 doorman.",
        "property_type": "studio",
        "location": "Manhattan, NY",
        "price": Decimal("520000.00"),
        "currency": "USD",
        "bedrooms": 0,
        "bathrooms": Decimal("1.0"),
        "area_sqft": 610,
        "availability_status": "available",
        "image_url": "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1000&q=80",
        "features": ["24/7 Doorman", "12ft Ceilings", "In-Unit Laundry", "Subway Access"],
        "is_demo": True,
    },
    {
        "title": "[DEMO] Desert Horizon Resort Villa",
        "description": "Single-story desert contemporary estate overlooking mountain preserves. Features travertine outdoor kitchen, sunken fire pit, wine room, and shaded veranda.",
        "property_type": "villa",
        "location": "Scottsdale, AZ",
        "price": Decimal("1790000.00"),
        "currency": "USD",
        "bedrooms": 5,
        "bathrooms": Decimal("4.5"),
        "area_sqft": 4100,
        "availability_status": "reserved",
        "image_url": "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1000&q=80",
        "features": ["Mountain Views", "Outdoor Kitchen", "Wine Cellar", "Gated Community"],
        "is_demo": True,
    },
    {
        "title": "[DEMO] River North Sky Duplex",
        "description": "Two-story modern duplex residence with floating steel staircase, private library alcove, skyline views, and heated underground parking.",
        "property_type": "duplex",
        "location": "Chicago, IL",
        "price": Decimal("865000.00"),
        "currency": "USD",
        "bedrooms": 3,
        "bathrooms": Decimal("2.5"),
        "area_sqft": 2150,
        "availability_status": "available",
        "image_url": "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1000&q=80",
        "features": ["Duplex Layout", "Skyline View", "Heated Parking", "Private Balcony"],
        "is_demo": True,
    },
    {
        "title": "[DEMO] LoHi Boutique Commercial Suite",
        "description": "Street-level modern commercial space suited for design studio, medical clinic, or wealth advisory office. High foot-traffic corridor with dedicated client parking.",
        "property_type": "commercial",
        "location": "Denver, CO",
        "price": Decimal("1120000.00"),
        "currency": "USD",
        "bedrooms": 0,
        "bathrooms": Decimal("2.0"),
        "area_sqft": 2600,
        "availability_status": "under_offer",
        "image_url": "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1000&q=80",
        "features": ["Street Frontage", "ADA Accessible", "Fiber Internet", "6 Parking Spaces"],
        "is_demo": True,
    },
    {
        "title": "[DEMO] Coral Gables Garden Residence",
        "description": "Serene 3-bedroom apartment surrounded by banyan canopies. Includes private elevator foyer, summer kitchen balcony, and resort-style lap pool.",
        "property_type": "apartment",
        "location": "Coral Gables, Miami, FL",
        "price": Decimal("680000.00"),
        "currency": "USD",
        "bedrooms": 3,
        "bathrooms": Decimal("2.0"),
        "area_sqft": 1680,
        "availability_status": "available",
        "image_url": "https://images.unsplash.com/photo-1600566753376-12c8ab7fb75b?auto=format&fit=crop&w=1000&q=80",
        "features": ["Private Elevator", "Lap Pool", "Summer Kitchen", "2 Covered Spots"],
        "is_demo": True,
    },
]


def seed_admin(db: Session) -> AdminUser:
    settings = get_settings()
    email = settings.DEFAULT_ADMIN_EMAIL.lower().strip()
    existing = db.execute(select(AdminUser).where(AdminUser.email == email)).scalar_one_or_none()
    if existing:
        return existing

    admin = AdminUser(
        email=email,
        full_name=settings.DEFAULT_ADMIN_NAME,
        hashed_password=hash_password(settings.DEFAULT_ADMIN_PASSWORD),
        role="admin",
        is_active=True,
    )
    db.add(admin)
    db.commit()
    db.refresh(admin)
    logger.info("Seeded default admin account: %s", email)
    return admin


def seed_properties(db: Session) -> int:
    existing_count = db.query(Property).count()
    if existing_count > 0:
        return 0
    for item in DEMO_PROPERTIES:
        db.add(Property(**item))
    db.commit()
    logger.info("Seeded %d demo properties.", len(DEMO_PROPERTIES))
    return len(DEMO_PROPERTIES)


def seed_conversations_and_leads(db: Session) -> None:
    if db.query(Conversation).count() == 0:
        c1 = Conversation(
            session_id="demo-session-miami-001",
            visitor_name="Elena Rostova [Demo]",
            visitor_email="elena.demo@example.com",
            channel="web_chat",
            status="active",
        )
        c2 = Conversation(
            session_id="demo-session-austin-002",
            visitor_name="Marcus Vance [Demo]",
            visitor_email="marcus.demo@example.com",
            channel="embed_widget",
            status="active",
        )
        db.add_all([c1, c2])
        db.flush()

        db.add_all(
            [
                Message(
                    conversation_id=c1.id,
                    role="user",
                    content="Hi, do you have any 3-bedroom apartments in Miami under $750k?",
                ),
                Message(
                    conversation_id=c1.id,
                    role="assistant",
                    content="Yes! Based on our current listings, the [DEMO] Coral Gables Garden Residence in Coral Gables, Miami, FL is available at $680,000 with 3 bedrooms, 2 bathrooms, and 1,680 sqft. Would you like to schedule a viewing?",
                    model_used="demo-seed",
                ),
                Message(
                    conversation_id=c2.id,
                    role="user",
                    content="What are the typical buyer closing costs and how do I book a villa tour?",
                ),
                Message(
                    conversation_id=c2.id,
                    role="assistant",
                    content="Per our agency Financing & Closing Costs FAQ, buyer closing costs typically range between 2% and 4% of the purchase price. Private viewings run daily 9:00 AM to 6:30 PM.",
                    model_used="demo-seed",
                ),
            ]
        )
        db.commit()
    else:
        c1 = db.execute(select(Conversation)).scalars().first()
        c2 = c1

    if db.query(Lead).count() == 0:
        demo_leads = [
            {
                "full_name": "Elena Rostova [Demo]",
                "email": "elena.demo@example.com",
                "phone": "+1-305-555-0148",
                "preferred_location": "Miami, FL",
                "budget": Decimal("750000.00"),
                "property_type": "apartment",
                "bedrooms": 3,
                "additional_requirements": "Pre-approved mortgage ready, looking to schedule a viewing this month for Coral Gables residence.",
                "pipeline_stage": "viewing_scheduled",
                "source_conversation_id": c1.id if c1 else None,
                "source_channel": "web_chat",
                "notes": "Demo Hot Lead — pre-approved buyer.",
            },
            {
                "full_name": "Marcus Vance [Demo]",
                "email": "marcus.demo@example.com",
                "phone": "+1-512-555-0192",
                "preferred_location": "Austin, TX",
                "budget": Decimal("1400000.00"),
                "property_type": "villa",
                "bedrooms": 4,
                "additional_requirements": "Interested in Oakridge Courtyard Villa. Comparing two Austin neighborhoods and ready to purchase with cash.",
                "pipeline_stage": "contacted",
                "source_conversation_id": c2.id if c2 else None,
                "source_channel": "embed_widget",
                "notes": "Demo Hot Lead — cash buyer comparing Austin properties.",
            },
            {
                "full_name": "Priya Nair [Demo]",
                "email": "priya.demo@example.com",
                "phone": None,
                "preferred_location": "Seattle, WA",
                "budget": Decimal("750000.00"),
                "property_type": "apartment",
                "bedrooms": 2,
                "additional_requirements": "Exploring downtown condos near waterfront.",
                "pipeline_stage": "new",
                "source_conversation_id": None,
                "source_channel": "web_chat",
                "notes": "Demo Warm Lead — missing phone number and urgency.",
            },
            {
                "full_name": "Daniel Brooks [Demo]",
                "email": "daniel.demo@example.com",
                "phone": None,
                "preferred_location": "San Diego, CA",
                "budget": Decimal("950000.00"),
                "property_type": None,
                "bedrooms": None,
                "additional_requirements": "Just browsing coastal options for next year.",
                "pipeline_stage": "new",
                "source_conversation_id": None,
                "source_channel": "embed_widget",
                "notes": "Demo Warm Lead — early comparison.",
            },
            {
                "full_name": "Samira Haddad [Demo]",
                "email": None,
                "phone": None,
                "preferred_location": "Chicago, IL",
                "budget": None,
                "property_type": None,
                "bedrooms": None,
                "additional_requirements": "General market inquiry.",
                "pipeline_stage": "new",
                "source_conversation_id": None,
                "source_channel": "web_chat",
                "notes": "Demo Cold Lead — early research.",
            },
        ]
        for item in demo_leads:
            scoring = score_lead(
                email=item["email"],
                phone=item["phone"],
                preferred_location=item["preferred_location"],
                budget=item["budget"],
                property_type=item["property_type"],
                bedrooms=item["bedrooms"],
                additional_requirements=item["additional_requirements"],
            )
            db.add(
                Lead(
                    **item,
                    lead_score=scoring.score,
                    qualification_status=scoring.status,
                    score_breakdown=scoring.breakdown,
                )
            )
        db.commit()
        logger.info("Seeded %d demo leads.", len(demo_leads))


def seed_knowledge_documents(db: Session) -> None:
    # Remove any previously failed demo seed rows so seeding can retry cleanly
    db.query(KnowledgeDocument).filter(
        KnowledgeDocument.is_demo.is_(True), KnowledgeDocument.status == "failed"
    ).delete()
    db.commit()

    if db.query(KnowledgeDocument).count() > 0:
        return

    docs_dir = Path(__file__).parent / "demo_docs"
    demo_files = [
        (
            docs_dir / "agency_buying_and_viewing_guide.txt",
            "[DEMO] Agency Buying & Property Viewing Guide",
            "agency_buying_and_viewing_guide.txt",
        ),
        (
            docs_dir / "mortgage_financing_and_fees_faq.txt",
            "[DEMO] Mortgage Financing & Closing Costs FAQ",
            "mortgage_financing_and_fees_faq.txt",
        ),
    ]
    for path, title, filename in demo_files:
        if path.exists():
            KnowledgeService.ingest_local_file(
                db=db,
                file_path=path,
                title=title,
                filename=filename,
                is_demo=True,
            )
    logger.info("Seeded demo RAG knowledge base documents.")


def run_seed(seed_rag: bool = True) -> None:
    db = SessionLocal()
    try:
        seed_admin(db)
        seed_properties(db)
        seed_conversations_and_leads(db)
        if seed_rag:
            seed_knowledge_documents(db)
    finally:
        db.close()


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    run_seed(seed_rag=True)
