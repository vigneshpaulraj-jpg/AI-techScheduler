"""
Leave Service Interface - Abstract contract for leave operations.

This interface defines the public API for leave service operations.
All cross-module dependencies should use this interface, not the concrete implementation.
"""

from abc import ABC, abstractmethod
from typing import List, Optional
from modules.leaves.schemas import LeaveResponse, LeaveCreate


class LeaveServiceInterface(ABC):
    """
    Abstract interface for leave service operations.
    
    This interface ensures loose coupling between modules and enables:
    - Easy mocking for unit tests
    - Future implementation swapping
    - Clear contract definition
    """
    
    @abstractmethod
    def get_all_leaves(self) -> List[LeaveResponse]:
        """
        Retrieve all leave records.
        
        Returns:
            List[LeaveResponse]: List of all leave records
        """
        pass
    
    @abstractmethod
    def get_leave_by_id(self, leave_id: str) -> Optional[LeaveResponse]:
        """
        Retrieve a leave record by ID.
        
        Args:
            leave_id: UUID string identifier
            
        Returns:
            Optional[LeaveResponse]: Leave record if found, None otherwise
        """
        pass
    
    @abstractmethod
    def create_leave(self, leave_data: LeaveCreate) -> LeaveResponse:
        """
        Create a new leave record.
        
        Args:
            leave_data: Leave creation data
            
        Returns:
            LeaveResponse: The created leave record
        """
        pass
    
    @abstractmethod
    def get_leaves_by_technician(self, technician_id: str) -> List[LeaveResponse]:
        """
        Get all leave records for a specific technician.
        
        Args:
            technician_id: UUID string of the technician
            
        Returns:
            List[LeaveResponse]: List of leave records for the technician
        """
        pass
    
    @abstractmethod
    def delete_leave(self, leave_id: str) -> bool:
        """
        Delete a leave record.
        
        Args:
            leave_id: UUID string identifier
            
        Returns:
            bool: True if deleted, False if not found
        """
        pass
