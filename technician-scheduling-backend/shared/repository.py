"""
Repository Interface - Base contract for all data access layers.

MANDATORY: All repository implementations MUST inherit from RepositoryInterface[T].

This ensures:
- Consistent data access patterns across modules
- Easy replacement of in-memory storage with database
- Contract-driven design for future microservice extraction
"""

from abc import ABC, abstractmethod
from typing import Generic, TypeVar, List, Optional

T = TypeVar('T')


class RepositoryInterface(ABC, Generic[T]):
    """
    Abstract base class for all repository implementations.
    
    CONTRACT COMPLIANCE:
    - All repositories MUST implement these 5 methods
    - Repositories MUST remain data-focused (no business logic)
    - Business-specific operations belong in the service layer
    
    Type Parameter:
        T: The entity type this repository manages (e.g., TechnicianResponse, JobResponse)
    """
    
    @abstractmethod
    def get_all(self) -> List[T]:
        """
        Retrieve all entities from the data store.
        
        Returns:
            List[T]: List of all entities (may be empty)
        """
        pass
    
    @abstractmethod
    def get_by_id(self, entity_id: str) -> Optional[T]:
        """
        Retrieve a single entity by its ID.
        
        Args:
            entity_id: UUID string identifier
            
        Returns:
            Optional[T]: The entity if found, None otherwise
        """
        pass
    
    @abstractmethod
    def create(self, entity: T) -> T:
        """
        Create a new entity in the data store.
        
        Args:
            entity: The entity to create (with ID already generated)
            
        Returns:
            T: The created entity
        """
        pass
    
    @abstractmethod
    def update(self, entity_id: str, entity: T) -> Optional[T]:
        """
        Update an existing entity in the data store.
        
        CONTRACT COMPLIANCE:
        - This is a STANDARD update method that accepts the full entity
        - Business logic (like status updates) MUST be handled in service layer
        - Do NOT create custom update methods like update_status()
        
        Args:
            entity_id: UUID string identifier
            entity: The updated entity
            
        Returns:
            Optional[T]: The updated entity if found, None otherwise
        """
        pass
    
    @abstractmethod
    def delete(self, entity_id: str) -> bool:
        """
        Delete an entity from the data store.
        
        Args:
            entity_id: UUID string identifier
            
        Returns:
            bool: True if deleted, False if not found
        """
        pass
