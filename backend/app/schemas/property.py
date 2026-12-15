import uuid
from datetime import datetime
from decimal import Decimal
from typing import List, Literal, Optional

from pydantic import BaseModel, Field

PropertyType = Literal[
    "apartment",
    "villa",
    "penthouse",
    "townhouse",
    "commercial",
    "studio",
    "duplex",
]

AvailabilityStatus = Literal["available", "reserved", "sold", "under_offer"]


class PropertyBase(BaseModel):
    title: str = Field(min_length=3, max_length=200)
    description: str = Field(min_length=10, max_length=5000)
    property_type: PropertyType
    location: str = Field(min_length=2, max_length=200)
    price: Decimal = Field(gt=0)
    currency: str = Field(default="USD", min_length=3, max_length=10)
    bedrooms: int = Field(ge=0, le=50)
    bathrooms: Decimal = Field(ge=0, le=50)
    area_sqft: int = Field(gt=0, le=1000000)
    availability_status: AvailabilityStatus = "available"
    image_url: Optional[str] = Field(default=None, max_length=500)
    features: List[str] = Field(default_factory=list)


class PropertyCreate(PropertyBase):
    is_demo: bool = False


class PropertyUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=3, max_length=200)
    description: Optional[str] = Field(default=None, min_length=10, max_length=5000)
    property_type: Optional[PropertyType] = None
    location: Optional[str] = Field(default=None, min_length=2, max_length=200)
    price: Optional[Decimal] = Field(default=None, gt=0)
    currency: Optional[str] = Field(default=None, min_length=3, max_length=10)
    bedrooms: Optional[int] = Field(default=None, ge=0, le=50)
    bathrooms: Optional[Decimal] = Field(default=None, ge=0, le=50)
    area_sqft: Optional[int] = Field(default=None, gt=0, le=1000000)
    availability_status: Optional[AvailabilityStatus] = None
    image_url: Optional[str] = Field(default=None, max_length=500)
    features: Optional[List[str]] = None


class PropertyOut(PropertyBase):
    id: uuid.UUID
    is_demo: bool
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class PropertyListResponse(BaseModel):
    items: List[PropertyOut]
    total: int
