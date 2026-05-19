"""
Skill Service - Business logic layer for skill operations.

INSTANCE SAFETY:
- This service is STATELESS (no mutable instance variables except injected dependencies)
- Safe for multiple instantiations per request
- Thread-safe and reentrant
"""

import uuid
from typing import List, Optional
from modules.skills.interfaces import SkillServiceInterface
from modules.skills.repository import SkillRepository
from modules.skills.schemas import SkillResponse, SkillCreate, SkillUpdate


class SkillService(SkillServiceInterface):
    """
    Concrete implementation of skill service.
    
    STATELESS SERVICE:
    - No mutable state across requests
    - Only holds injected repository dependency
    - Safe for concurrent request handling
    
    LIGHTWEIGHT BUSINESS LOGIC:
    - Handles UUID generation for new skills
    - Delegates data access to repository
    - Minimal validation (Pydantic handles most validation)
    """
    
    def __init__(self, repository: SkillRepository):
        """
        Initialize service with repository dependency.
        
        Args:
            repository: Skill repository instance (injected)
        """
        self.repository = repository
    
    def get_all_skills(self) -> List[SkillResponse]:
        """
        Retrieve all skills.
        
        Returns:
            List[SkillResponse]: List of all skill records
        """
        return self.repository.get_all()
    
    def get_skill_by_id(self, skill_id: str) -> Optional[SkillResponse]:
        """
        Retrieve a skill by ID.
        
        Args:
            skill_id: UUID string identifier
            
        Returns:
            Optional[SkillResponse]: Skill if found, None otherwise
        """
        return self.repository.get_by_id(skill_id)
    
    def create_skill(self, skill_data: SkillCreate) -> SkillResponse:
        """
        Create a new skill.
        
        BUSINESS LOGIC:
        - Generates UUID for new skill
        - Validates data through Pydantic model
        
        Args:
            skill_data: Skill creation data
            
        Returns:
            SkillResponse: The created skill
        """
        # Generate UUID for new skill
        skill_id = str(uuid.uuid4())
        
        # Create skill entity with generated ID
        skill = SkillResponse(
            id=skill_id,
            **skill_data.model_dump()
        )
        
        # Persist using standard repository contract
        return self.repository.create(skill)
    
    def update_skill(self, skill_id: str, skill_data: SkillUpdate) -> Optional[SkillResponse]:
        """
        Update an existing skill.
        
        BUSINESS LOGIC:
        - Fetches existing skill
        - Applies partial updates (only provided fields)
        - Validates updated data through Pydantic model
        - Uses standard repository.update() method
        
        Args:
            skill_id: UUID string identifier
            skill_data: Skill update data (partial updates allowed)
            
        Returns:
            Optional[SkillResponse]: Updated skill if found, None otherwise
        """
        # Fetch existing skill
        existing_skill = self.repository.get_by_id(skill_id)
        if not existing_skill:
            return None
        
        # Apply partial updates (only update provided fields)
        update_dict = skill_data.model_dump(exclude_unset=True)
        updated_skill = existing_skill.model_copy(update=update_dict)
        
        # Persist using standard repository contract
        return self.repository.update(skill_id, updated_skill)
    
    def delete_skill(self, skill_id: str) -> bool:
        """
        Delete a skill.
        
        Args:
            skill_id: UUID string identifier
            
        Returns:
            bool: True if deleted, False if not found
        """
        return self.repository.delete(skill_id)
