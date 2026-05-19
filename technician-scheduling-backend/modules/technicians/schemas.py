"""
Technician Data Transfer Objects (DTOs).

These Pydantic models define the API contract for technician endpoints.
"""

from pydantic import BaseModel, Field, field_validator
from typing import List
import re


class TechnicianResponse(BaseModel):
    """
    Technician response schema.
    
    This model represents a technician entity in API responses.
    """
    
    id: str = Field(..., description="UUID string identifier")
    name: str = Field(..., description="Technician full name")
    region: str = Field(..., description="Geographic region (e.g., North, South, East, West)")
    employmentType: str = Field(..., description="Employment type (e.g., Full-Time, Part-Time, Contract)")
    skills: List[str] = Field(..., description="List of skill names from predefined skill list")
    status: str = Field(..., description="Current status (e.g., Active, Inactive, On Leave)")
    shiftStart: str = Field(
        ..., 
        description="Shift start time in 24-hour format (HH:MM)",
        pattern=r"^([01]\d|2[0-3]):([0-5]\d)$"
    )
    shiftEnd: str = Field(
        ..., 
        description="Shift end time in 24-hour format (HH:MM)",
        pattern=r"^([01]\d|2[0-3]):([0-5]\d)$"
    )
    
    @field_validator('shiftStart', 'shiftEnd')
    @classmethod
    def validate_time_format(cls, v: str) -> str:
        """
        Validate time format is HH:MM in 24-hour format.
        
        Args:
            v: Time string to validate
            
        Returns:
            str: Validated time string
            
        Raises:
            ValueError: If time format is invalid
        """
        pattern = r"^([01]\d|2[0-3]):([0-5]\d)$"
        if not re.match(pattern, v):
            raise ValueError(
                f"Time must be in 24-hour format HH:MM (00:00 to 23:59), got: {v}"
            )
        return v
    
    class Config:
        json_schema_extra = {
            "example": {
                "id": "550e8400-e29b-41d4-a716-446655440000",
                "name": "John Smith",
                "region": "North",
                "employmentType": "Full-Time",
                "skills": ["Solar O&M", "Inverter Maintenance"],
                "status": "Active",
                "shiftStart": "08:00",
                "shiftEnd": "17:00"
            }
        }
