"""
Job Data Transfer Objects (DTOs).

These Pydantic models define the API contract for job endpoints.
"""

from pydantic import BaseModel, Field, field_validator
from typing import List
from datetime import datetime


class JobCreate(BaseModel):
    """
    Job creation request schema.
    
    This model represents the data required to create a new job.
    """
    
    title: str = Field(..., min_length=1, max_length=200, description="Job title")
    description: str = Field(..., min_length=1, description="Detailed job description")
    region: str = Field(..., description="Geographic region (e.g., North, South, East, West)")
    requiredSkills: List[str] = Field(..., min_items=1, description="List of required skill names (must not be empty)")
    scheduledDate: str = Field(..., description="Scheduled date in ISO 8601 format (YYYY-MM-DD)")
    estimatedDuration: int = Field(..., gt=0, description="Estimated duration in hours (must be positive)")
    priority: str = Field(..., description="Job priority: Low, Medium, High, Critical")
    
    @field_validator('scheduledDate')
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
    
    @field_validator('priority')
    @classmethod
    def validate_priority(cls, v: str) -> str:
        """
        Validate priority is one of the allowed values.
        
        Args:
            v: Priority string to validate
            
        Returns:
            str: Validated priority string
            
        Raises:
            ValueError: If priority is invalid
        """
        allowed_priorities = ["Low", "Medium", "High", "Critical"]
        if v not in allowed_priorities:
            raise ValueError(f"Priority must be one of {allowed_priorities}, got: {v}")
        return v
    
    class Config:
        json_schema_extra = {
            "example": {
                "title": "Solar Panel Maintenance",
                "description": "Routine maintenance of solar panels at Site A",
                "region": "North",
                "requiredSkills": ["Solar O&M", "Inverter Maintenance"],
                "scheduledDate": "2024-02-15",
                "estimatedDuration": 8,
                "priority": "High"
            }
        }


class JobUpdate(BaseModel):
    """
    Job update request schema.
    
    This model represents the data that can be updated for an existing job.
    All fields are optional to allow partial updates.
    """
    
    title: str | None = Field(None, min_length=1, max_length=200, description="Job title")
    description: str | None = Field(None, min_length=1, description="Detailed job description")
    region: str | None = Field(None, description="Geographic region")
    requiredSkills: List[str] | None = Field(None, min_items=1, description="List of required skill names")
    scheduledDate: str | None = Field(None, description="Scheduled date in ISO 8601 format (YYYY-MM-DD)")
    estimatedDuration: int | None = Field(None, gt=0, description="Estimated duration in hours")
    priority: str | None = Field(None, description="Job priority: Low, Medium, High, Critical")
    status: str | None = Field(None, description="Job status: Pending, Assigned, In Progress, Completed, Cancelled")
    
    @field_validator('scheduledDate')
    @classmethod
    def validate_date_format(cls, v: str | None) -> str | None:
        """Validate date format if provided."""
        if v is not None:
            try:
                datetime.fromisoformat(v)
            except ValueError:
                raise ValueError(f"Date must be in ISO 8601 format (YYYY-MM-DD), got: {v}")
        return v
    
    @field_validator('priority')
    @classmethod
    def validate_priority(cls, v: str | None) -> str | None:
        """Validate priority if provided."""
        if v is not None:
            allowed_priorities = ["Low", "Medium", "High", "Critical"]
            if v not in allowed_priorities:
                raise ValueError(f"Priority must be one of {allowed_priorities}, got: {v}")
        return v
    
    @field_validator('status')
    @classmethod
    def validate_status(cls, v: str | None) -> str | None:
        """Validate status if provided."""
        if v is not None:
            allowed_statuses = ["Pending", "Assigned", "In Progress", "Completed", "Cancelled"]
            if v not in allowed_statuses:
                raise ValueError(f"Status must be one of {allowed_statuses}, got: {v}")
        return v


class JobResponse(BaseModel):
    """
    Job response schema.
    
    This model represents a job entity in API responses.
    """
    
    id: str = Field(..., description="UUID string identifier")
    title: str = Field(..., description="Job title")
    description: str = Field(..., description="Detailed job description")
    region: str = Field(..., description="Geographic region")
    requiredSkills: List[str] = Field(..., description="List of required skill names")
    scheduledDate: str = Field(..., description="Scheduled date in ISO 8601 format (YYYY-MM-DD)")
    estimatedDuration: int = Field(..., description="Estimated duration in hours")
    priority: str = Field(..., description="Job priority: Low, Medium, High, Critical")
    status: str = Field(..., description="Job status: Pending, Assigned, In Progress, Completed, Cancelled")
    
    @field_validator('scheduledDate')
    @classmethod
    def validate_date_format(cls, v: str) -> str:
        """Validate date format is YYYY-MM-DD (ISO 8601)."""
        try:
            datetime.fromisoformat(v)
        except ValueError:
            raise ValueError(f"Date must be in ISO 8601 format (YYYY-MM-DD), got: {v}")
        return v
    
    @field_validator('priority')
    @classmethod
    def validate_priority(cls, v: str) -> str:
        """Validate priority is one of the allowed values."""
        allowed_priorities = ["Low", "Medium", "High", "Critical"]
        if v not in allowed_priorities:
            raise ValueError(f"Priority must be one of {allowed_priorities}, got: {v}")
        return v
    
    @field_validator('status')
    @classmethod
    def validate_status(cls, v: str) -> str:
        """Validate status is one of the allowed values."""
        allowed_statuses = ["Pending", "Assigned", "In Progress", "Completed", "Cancelled"]
        if v not in allowed_statuses:
            raise ValueError(f"Status must be one of {allowed_statuses}, got: {v}")
        return v
    
    class Config:
        json_schema_extra = {
            "example": {
                "id": "550e8400-e29b-41d4-a716-446655440000",
                "title": "Solar Panel Maintenance",
                "description": "Routine maintenance of solar panels at Site A",
                "region": "North",
                "requiredSkills": ["Solar O&M", "Inverter Maintenance"],
                "scheduledDate": "2024-02-15",
                "estimatedDuration": 8,
                "priority": "High",
                "status": "Pending"
            }
        }
