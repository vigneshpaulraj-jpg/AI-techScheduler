"""
Leave Service - Business logic layer for leave operations.

INSTANCE SAFETY:
- This service is STATELESS (no mutable instance variables except injected dependencies)
- Safe for multiple instantiations per request
- Thread-safe and reentrant
"""

import uuid
from typing import List, Optional
from modules.leaves.interfaces import LeaveServiceInterface
from modules.leaves.repository import LeaveRepository
from modules.leaves.schemas import LeaveResponse, LeaveCreate


class LeaveService(LeaveServiceInterface):
    """
    Concrete implementation of leave service.
    
    STATELESS SERVICE:
    - No mutable state across requests
    - Only holds injected repository dependency
    - Safe for concurrent request handling
    
    BUSINESS LOGIC LAYER:
    - Handles UUID generation for new leave records
    - Delegates data access to repository
    - No complex business rules (leave validation happens in assignment module)
    """
    
    def __init__(self, repository: LeaveRepository):
        """
        Initialize service with repository dependency.
        
        Args:
            repository: Leave repository instance (injected)
        """
        self.repository = repository
    
    def get_all_leaves(self) -> List[LeaveResponse]:
        """
        Retrieve all leave records.
        
        Returns:
            List[LeaveResponse]: List of all leave records
        """
        return self.repository.get_all()
    
    def get_leave_by_id(self, leave_id: str) -> Optional[LeaveResponse]:
        """
        Retrieve a leave record by ID.
        
        Args:
            leave_id: UUID string identifier
            
        Returns:
            Optional[LeaveResponse]: Leave record if found, None otherwise
        """
        return self.repository.get_by_id(leave_id)
    
    def create_leave(self, leave_data: LeaveCreate) -> LeaveResponse:
        """
        Create a new leave record.
        
        BUSINESS LOGIC:
        - Generates UUID for new leave record
        - Validates data through Pydantic model
        
        Args:
            leave_data: Leave creation data
            
        Returns:
            LeaveResponse: The created leave record
        """
        # Generate UUID for new leave record
        leave_id = str(uuid.uuid4())
        
        # Create leave entity with generated ID
        leave = LeaveResponse(
            id=leave_id,
            **leave_data.model_dump()
        )
        
        # Persist using standard repository contract
        return self.repository.create(leave)
    
    def get_leaves_by_technician(self, technician_id: str) -> List[LeaveResponse]:
        """
        Get all leave records for a specific technician.
        
        Args:
            technician_id: UUID string of the technician
            
        Returns:
            List[LeaveResponse]: List of leave records for the technician
        """
        return self.repository.get_by_technician_id(technician_id)
    
    def delete_leave(self, leave_id: str) -> bool:
        """
        Delete a leave record.
        
        Args:
            leave_id: UUID string identifier
            
        Returns:
            bool: True if deleted, False if not found
        """
        return self.repository.delete(leave_id)
