"""
Skill Data Transfer Objects (DTOs).

These Pydantic models define the API contract for skill endpoints.
"""

from pydantic import BaseModel, Field
from typing import Optional


class SkillCreate(BaseModel):
    """
    Skill creation request schema.
    
    This model represents the data required to create a new skill.
    """
    
    name: str = Field(..., min_length=1, max_length=100, description="Skill name")
    category: str = Field(..., description="Skill category (e.g., Solar, Wind, Electrical, Safety)")
    description: Optional[str] = Field(None, description="Optional detailed description of the skill")
    active: bool = Field(True, description="Whether the skill is currently active")
    
    class Config:
        json_schema_extra = {
            "example": {
                "name": "Solar O&M",
                "category": "Solar",
                "description": "Solar panel operations and maintenance",
                "active": True
            }
        }


class SkillUpdate(BaseModel):
    """
    Skill update request schema.
    
    This model represents the data that can be updated for an existing skill.
    All fields are optional to allow partial updates.
    """
    
    name: Optional[str] = Field(None, min_length=1, max_length=100, description="Skill name")
    category: Optional[str] = Field(None, description="Skill category")
    description: Optional[str] = Field(None, description="Detailed description of the skill")
    active: Optional[bool] = Field(None, description="Whether the skill is currently active")


class SkillResponse(BaseModel):
    """
    Skill response schema.
    
    This model represents a skill entity in API responses.
    """
    
    id: str = Field(..., description="UUID string identifier")
    name: str = Field(..., description="Skill name")
    category: str = Field(..., description="Skill category")
    description: Optional[str] = Field(None, description="Detailed description of the skill")
    active: bool = Field(..., description="Whether the skill is currently active")
    
    class Config:
        json_schema_extra = {
            "example": {
                "id": "550e8400-e29b-41d4-a716-446655440000",
                "name": "Solar O&M",
                "category": "Solar",
                "description": "Solar panel operations and maintenance",
                "active": True
            }
        }
