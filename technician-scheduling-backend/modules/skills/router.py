"""
Skill Router - HTTP endpoints for skill operations.

This module defines the FastAPI router for skill-related endpoints.
"""

from fastapi import APIRouter, Depends, HTTPException, status
from typing import List
from modules.skills.interfaces import SkillServiceInterface
from modules.skills.schemas import SkillResponse, SkillCreate, SkillUpdate
from core.dependencies import get_skill_service


router = APIRouter(prefix="/skills", tags=["skills"])


@router.get("", response_model=List[SkillResponse])
def get_skills(
    service: SkillServiceInterface = Depends(get_skill_service)
):
    """
    Retrieve all skills.
    
    Returns:
        List[SkillResponse]: List of all skill records
    """
    return service.get_all_skills()


@router.get("/{skill_id}", response_model=SkillResponse)
def get_skill(
    skill_id: str,
    service: SkillServiceInterface = Depends(get_skill_service)
):
    """
    Retrieve a specific skill by ID.
    
    Args:
        skill_id: UUID string identifier
        
    Returns:
        SkillResponse: The skill record
        
    Raises:
        HTTPException: 404 if skill not found
    """
    skill = service.get_skill_by_id(skill_id)
    if not skill:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Skill not found"
        )
    return skill


@router.post("", response_model=SkillResponse, status_code=status.HTTP_201_CREATED)
def create_skill(
    skill_data: SkillCreate,
    service: SkillServiceInterface = Depends(get_skill_service)
):
    """
    Create a new skill.
    
    Args:
        skill_data: Skill creation data
        
    Returns:
        SkillResponse: The created skill
        
    Raises:
        HTTPException: 422 if validation fails
    """
    return service.create_skill(skill_data)


@router.put("/{skill_id}", response_model=SkillResponse)
def update_skill(
    skill_id: str,
    skill_data: SkillUpdate,
    service: SkillServiceInterface = Depends(get_skill_service)
):
    """
    Update an existing skill (supports partial updates).
    
    Args:
        skill_id: UUID string identifier
        skill_data: Skill update data
        
    Returns:
        SkillResponse: The updated skill
        
    Raises:
        HTTPException: 404 if skill not found
    """
    updated_skill = service.update_skill(skill_id, skill_data)
    if not updated_skill:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Skill not found"
        )
    return updated_skill


@router.delete("/{skill_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_skill(
    skill_id: str,
    service: SkillServiceInterface = Depends(get_skill_service)
):
    """
    Delete a skill.
    
    Args:
        skill_id: UUID string identifier
        
    Raises:
        HTTPException: 404 if skill not found
    """
    deleted = service.delete_skill(skill_id)
    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Skill not found"
        )
