import re
import uuid
from decimal import Decimal
from typing import List, Optional, Tuple

from fastapi import HTTPException, status
from sqlalchemy import asc, desc, func, or_, select
from sqlalchemy.orm import Session

from app.models.property import Property
from app.schemas.property import PropertyCreate, PropertyUpdate

KNOWN_PROPERTY_TYPES = [
    "apartment",
    "villa",
    "penthouse",
    "townhouse",
    "commercial",
    "studio",
    "duplex",
]


class PropertyService:
    @staticmethod
    def list_properties(
        db: Session,
        search: Optional[str] = None,
        property_type: Optional[str] = None,
        availability_status: Optional[str] = None,
        min_price: Optional[Decimal] = None,
        max_price: Optional[Decimal] = None,
        bedrooms: Optional[int] = None,
        sort_by: str = "created_at",
        sort_order: str = "desc",
        limit: int = 50,
        offset: int = 0,
    ) -> Tuple[List[Property], int]:
        filters = []
        if search:
            term = f"%{search.strip()}%"
            filters.append(
                or_(
                    Property.title.ilike(term),
                    Property.location.ilike(term),
                    Property.description.ilike(term),
                )
            )
        if property_type:
            filters.append(Property.property_type == property_type)
        if availability_status:
            filters.append(Property.availability_status == availability_status)
        if min_price is not None:
            filters.append(Property.price >= min_price)
        if max_price is not None:
            filters.append(Property.price <= max_price)
        if bedrooms is not None:
            filters.append(Property.bedrooms >= bedrooms)

        total = db.scalar(select(func.count(Property.id)).where(*filters)) or 0

        sort_column = {
            "price": Property.price,
            "bedrooms": Property.bedrooms,
            "area_sqft": Property.area_sqft,
            "created_at": Property.created_at,
        }.get(sort_by, Property.created_at)
        order_fn = asc if sort_order == "asc" else desc

        items = (
            db.execute(
                select(Property)
                .where(*filters)
                .order_by(order_fn(sort_column))
                .offset(offset)
                .limit(limit)
            )
            .scalars()
            .all()
        )
        return list(items), total

    @staticmethod
    def get_property(db: Session, property_id: uuid.UUID) -> Property:
        prop = db.get(Property, property_id)
        if not prop:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Property not found.",
            )
        return prop

    @staticmethod
    def create_property(db: Session, payload: PropertyCreate) -> Property:
        prop = Property(**payload.model_dump())
        db.add(prop)
        db.commit()
        db.refresh(prop)
        return prop

    @staticmethod
    def update_property(
        db: Session, property_id: uuid.UUID, payload: PropertyUpdate
    ) -> Property:
        prop = PropertyService.get_property(db, property_id)
        update_data = payload.model_dump(exclude_unset=True)
        for field, value in update_data.items():
            setattr(prop, field, value)
        db.commit()
        db.refresh(prop)
        return prop

    @staticmethod
    def delete_property(db: Session, property_id: uuid.UUID) -> None:
        prop = PropertyService.get_property(db, property_id)
        db.delete(prop)
        db.commit()

    @staticmethod
    def find_matching_properties_for_query(
        db: Session, query: str, limit: int = 4
    ) -> List[Property]:
        """
        Retrieve real properties from PostgreSQL matching natural-language hints
        (property type, bedroom count, max budget, and location/title keywords).
        """
        all_props = (
            db.execute(
                select(Property).order_by(
                    # Prefer available listings first
                    desc(Property.availability_status == "available"),
                    desc(Property.created_at),
                )
            )
            .scalars()
            .all()
        )
        if not all_props:
            return []

        q_lower = query.lower()

        # Extract optional property type hint
        requested_types = [t for t in KNOWN_PROPERTY_TYPES if t in q_lower]

        # Extract optional bedroom hint (e.g., "3 bed", "3-bedroom", "3br")
        bed_match = re.search(r"(\d+)\s*(?:-|\s)?(?:bed|bedroom|bedrooms|br)\b", q_lower)
        requested_beds = int(bed_match.group(1)) if bed_match else None

        # Extract optional budget hint (e.g., "$850k", "$1.2m", "500000")
        max_budget: Optional[float] = None
        money_matches = re.findall(r"\$?\s*(\d+(?:\.\d+)?)\s*(k|m|million|thousand)?\b", q_lower)
        for num_str, suffix in money_matches:
            val = float(num_str)
            if suffix in ("m", "million"):
                val *= 1_000_000
            elif suffix in ("k", "thousand"):
                val *= 1_000
            if val >= 50_000:
                max_budget = val
                break

        tokens = [
            tok
            for tok in re.findall(r"[a-z]{3,}", q_lower)
            if tok
            not in {
                "the",
                "and",
                "for",
                "with",
                "are",
                "you",
                "have",
                "any",
                "looking",
                "want",
                "need",
                "show",
                "find",
                "properties",
                "property",
                "under",
                "around",
                "about",
                "what",
                "which",
                "available",
                "bedrooms",
                "bedroom",
                "price",
            }
        ]

        scored: List[Tuple[int, Property]] = []
        for prop in all_props:
            score = 0
            haystack = f"{prop.title} {prop.location} {prop.description} {prop.property_type} {' '.join(prop.features or [])}".lower()

            if prop.availability_status == "available":
                score += 2
            if requested_types and prop.property_type.lower() in requested_types:
                score += 5
            if requested_beds is not None:
                if prop.bedrooms == requested_beds:
                    score += 5
                elif abs(prop.bedrooms - requested_beds) == 1:
                    score += 2
            if max_budget is not None:
                if float(prop.price) <= max_budget:
                    score += 4
                elif float(prop.price) <= max_budget * 1.15:
                    score += 1

            for tok in tokens:
                if tok in prop.location.lower():
                    score += 4
                elif tok in haystack:
                    score += 2

            scored.append((score, prop))

        scored.sort(key=lambda item: item[0], reverse=True)
        matched = [prop for sc, prop in scored if sc > 2][:limit]
        if matched:
            return matched

        # Fallback: return top available properties so the bot always knows current inventory
        return [prop for _, prop in scored[:limit]]
