"""
Skill Service Interface - Abstract contract for skill operations.

This interface defines the public API for skill service operations.
All cross-module dependencies should use this interface, not the concrete implementation.
"""

from abc import ABC, abstractmethod
from typing import List, Optional
from modules.skills.schemas import SkillResponse, SkillCreate, SkillUpdate


class SkillServiceInterface(ABC):
    """
    Abstract interface for skill service operations.
    
    This interface ensures loose coupling between modules and enables:
    - Easy mocking for unit tests
    - Future implementation swapping
    - Clear contract definition
    """
    
    @abstractmethod
    def get_all_skills(self) -> List[SkillResponse]:
        """
        Retrieve all skills.
        
        Returns:
            List[SkillResponse]: List of all skill records
        """
        pass
    
    @abstractmethod
    def get_skill_by_id(self, skill_id: str) -> Optional[SkillResponse]:
        """
        Retrieve a skill by ID.
        
        Args:
            skill_id: UUID string identifier
            
        Returns:
            Optional[SkillResponse]: Skill if found, None otherwise
        """
        pass
    
    @abstractmethod
    def create_skill(self, skill_data: SkillCreate) -> SkillResponse:
        """
        Create a new skill.
        
        Args:
            skill_data: Skill creation data
            
        Returns:
            SkillResponse: The created skill
        """
        pass
    
    @abstractmethod
    def update_skill(self, skill_id: str, skill_data: SkillUpdate) -> Optional[SkillResponse]:
        """
        Update an existing skill.
        
        Args:
            skill_id: UUID string identifier
            skill_data: Skill update data (partial updates allowed)
            
        Returns:
            Optional[SkillResponse]: Updated skill if found, None otherwise
        """
        pass
    
    @abstractmethod
    def delete_skill(self, skill_id: str) -> bool:
        """
        Delete a skill.
        
        Args:
            skill_id: UUID string identifier
            
        Returns:
            bool: True if deleted, False if not found
        """
        pass
