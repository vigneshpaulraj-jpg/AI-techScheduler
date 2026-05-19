"""
Technician Service - Business logic layer for technician operations.

INSTANCE SAFETY:
- This service is STATELESS (no mutable instance variables except injected dependencies)
- Safe for multiple instantiations per request
- Thread-safe and reentrant
"""

from typing import List, Optional
from modules.technicians.interfaces import TechnicianServiceInterface
from modules.technicians.repository import TechnicianRepository
from modules.technicians.schemas import TechnicianResponse


class TechnicianService(TechnicianServiceInterface):
    """
    Concrete implementation of technician service.
    
    STATELESS SERVICE:
    - No mutable state across requests
    - Only holds injected repository dependency
    - Safe for concurrent request handling
    """
    
    def __init__(self, repository: TechnicianRepository):
        """
        Initialize service with repository dependency.
        
        Args:
            repository: Technician repository instance (injected)
        """
        self.repository = repository
    
    def get_all_technicians(self) -> List[TechnicianResponse]:
        """
        Retrieve all technicians.
        
        Returns:
            List[TechnicianResponse]: List of all technician records
        """
        return self.repository.get_all()
    
    def get_technician_by_id(self, technician_id: str) -> Optional[TechnicianResponse]:
        """
        Retrieve a technician by ID.
        
        Args:
            technician_id: UUID string identifier
            
        Returns:
            Optional[TechnicianResponse]: Technician if found, None otherwise
        """
        return self.repository.get_by_id(technician_id)
