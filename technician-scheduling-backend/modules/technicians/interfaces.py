"""
Technician Service Interface - Abstract contract for technician operations.

This interface defines the public API for the technician service.
Other modules depend on this interface, NOT the concrete implementation.
"""

from abc import ABC, abstractmethod
from typing import List, Optional
from modules.technicians.schemas import TechnicianResponse


class TechnicianServiceInterface(ABC):
    """
    Abstract interface for technician service operations.
    
    This interface enables:
    - Loose coupling between modules
    - Easy mocking for unit tests
    - Future microservice extraction
    """
    
    @abstractmethod
    def get_all_technicians(self) -> List[TechnicianResponse]:
        """
        Retrieve all technicians.
        
        Returns:
            List[TechnicianResponse]: List of all technician records
        """
        pass
    
    @abstractmethod
    def get_technician_by_id(self, technician_id: str) -> Optional[TechnicianResponse]:
        """
        Retrieve a technician by ID.
        
        Args:
            technician_id: UUID string identifier
            
        Returns:
            Optional[TechnicianResponse]: Technician if found, None otherwise
        """
        pass
