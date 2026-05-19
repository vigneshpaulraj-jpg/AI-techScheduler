"""
Leave Data Transfer Objects (DTOs).

These Pydantic models define the API contract for leave endpoints.
"""

from pydantic import BaseModel, Field, field_validator
from typing import Optional
from datetime import datetime


class LeaveCreate(BaseModel):
    """
    Leave creation request schema.
    
    This model represents the data required to create a new leave record.
    """
    
    technicianId: str = Field(..., description="UUID string of the technician")
    type: str = Field(..., description="Leave type: Leave, Training, Blocked")
    startDate: str = Field(..., description="Start date in ISO 8601 format (YYYY-MM-DD)")
    endDate: str = Field(..., description="End date in ISO 8601 format (YYYY-MM-DD)")
    notes: Optional[str] = Field(None, description="Optional notes about the leave")
    
    @field_validator('startDate', 'endDate')
    @classmethod
    def validate_date_format(cls, v: str) -> str:
        """
        Validate date format is YYYY-MM-DD (ISO 8601).
        
        Args:
            v: Date string to validate
            
        Returns:
            str: Validated date string
            
        Raises:
            ValueError: If date format is invalid
        """
        try:
            datetime.fromisoformat(v)
        except ValueError:
            raise ValueError(f"Date must be in ISO 8601 format (YYYY-MM-DD), got: {v}")
        return v
    
    @field_validator('type')
    @classmethod
    def validate_type(cls, v: str) -> str:
        """
        Validate leave type is one of the allowed values.
        
        Args:
            v: Leave type string to validate
            
        Returns:
            str: Validated leave type string
            
        Raises:
            ValueError: If leave type is invalid
        """
        allowed_types = ["Leave", "Training", "Blocked"]
        if v not in allowed_types:
            raise ValueError(f"Leave type must be one of {allowed_types}, got: {v}")
        return v
    
    class Config:
        json_schema_extra = {
            "example": {
                "technicianId": "tech-001",
                "type": "Leave",
                "startDate": "2024-02-20",
                "endDate": "2024-02-22",
                "notes": "Annual leave"
            }
        }


class LeaveResponse(BaseModel):
    """
    Leave response schema.
    
    This model represents a leave record in API responses.
    """
    
    id: str = Field(..., description="UUID string identifier")
    technicianId: str = Field(..., description="UUID string of the technician")
    type: str = Field(..., description="Leave type: Leave, Training, Blocked")
    startDate: str = Field(..., description="Start date in ISO 8601 format (YYYY-MM-DD)")
    endDate: str = Field(..., description="End date in ISO 8601 format (YYYY-MM-DD)")
    notes: Optional[str] = Field(None, description="Optional notes about the leave")
    
    @field_validator('startDate', 'endDate')
    @classmethod
    def validate_date_format(cls, v: str) -> str:
        """Validate date format is YYYY-MM-DD (ISO 8601)."""
        try:
            datetime.fromisoformat(v)
        except ValueError:
            raise ValueError(f"Date must be in ISO 8601 format (YYYY-MM-DD), got: {v}")
        return v
    
    @field_validator('type')
    @classmethod
    def validate_type(cls, v: str) -> str:
        """Validate leave type is one of the allowed values."""
        allowed_types = ["Leave", "Training", "Blocked"]
        if v not in allowed_types:
            raise ValueError(f"Leave type must be one of {allowed_types}, got: {v}")
        return v
    
    class Config:
        json_schema_extra = {
            "example": {
                "id": "550e8400-e29b-41d4-a716-446655440000",
                "technicianId": "tech-001",
                "type": "Leave",
                "startDate": "2024-02-20",
                "endDate": "2024-02-22",
                "notes": "Annual leave"
            }
        }
