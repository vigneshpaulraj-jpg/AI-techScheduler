"""
Technician Repository - Data access layer for technician records.

CONTRACT COMPLIANCE: Implements RepositoryInterface[TechnicianResponse]

REPOSITORY LIFECYCLE:
- This repository is expected to be SINGLETON-SCOPED via dependency injection
- The in-memory store is initialized once and shared across all requests
- Multiple repository instances would duplicate seeded data (not recommended)
- Singleton pattern is enforced by @lru_cache in core/dependencies.py
"""

from typing import List, Optional, Dict
from shared.repository import RepositoryInterface
from modules.technicians.schemas import TechnicianResponse


class TechnicianRepository(RepositoryInterface[TechnicianResponse]):
    """
    Data access layer for technicians.
    
    MANDATORY: Implements RepositoryInterface[TechnicianResponse]
    
    STATE PROTECTION:
    - All methods return COPIES of entities to prevent accidental mutation
    - Internal store (_store) is never exposed directly
    - This protects repository state integrity and prevents side effects
    
    LIFECYCLE:
    - Singleton-scoped (one instance per application)
    - In-memory store initialized once in constructor
    - Seeded data loaded during initialization
    """
    
    def __init__(self):
        """
        Initialize the repository with an empty store and seed data.
        
        SINGLETON ASSUMPTION:
        This constructor is called once per application lifecycle.
        Dependency injection (@lru_cache) ensures singleton behavior.
        """
        self._store: Dict[str, TechnicianResponse] = {}
        self._seed_data()
    
    def get_all(self) -> List[TechnicianResponse]:
        """
        Retrieve all technicians.
        
        STATE PROTECTION: Returns copies to prevent external mutation.
        
        Returns:
            List[TechnicianResponse]: List of all technician records (copies)
        """
        return [technician.model_copy() for technician in self._store.values()]
    
    def get_by_id(self, technician_id: str) -> Optional[TechnicianResponse]:
        """
        Retrieve a technician by ID.
        
        STATE PROTECTION: Returns a copy to prevent external mutation.
        
        Args:
            technician_id: UUID string identifier
            
        Returns:
            Optional[TechnicianResponse]: Technician copy if found, None otherwise
        """
        technician = self._store.get(technician_id)
        return technician.model_copy() if technician else None
    
    def create(self, technician: TechnicianResponse) -> TechnicianResponse:
        """
        Create a new technician record.
        
        STATE PROTECTION: Stores and returns a copy.
        
        Args:
            technician: Technician entity with ID already generated
            
        Returns:
            TechnicianResponse: The created technician (copy)
        """
        # Store a copy to prevent external mutation of stored entity
        self._store[technician.id] = technician.model_copy()
        # Return a copy to prevent external mutation
        return self._store[technician.id].model_copy()
    
    def update(self, technician_id: str, technician: TechnicianResponse) -> Optional[TechnicianResponse]:
        """
        Update an existing technician record.
        
        CONTRACT COMPLIANCE: Standard update method accepting full entity.
        STATE PROTECTION: Stores and returns a copy.
        
        Args:
            technician_id: UUID string identifier
            technician: Updated technician entity
            
        Returns:
            Optional[TechnicianResponse]: Updated technician copy if found, None otherwise
        """
        if technician_id in self._store:
            # Store a copy to prevent external mutation of stored entity
            self._store[technician_id] = technician.model_copy()
            # Return a copy to prevent external mutation
            return self._store[technician_id].model_copy()
        return None
    
    def delete(self, technician_id: str) -> bool:
        """
        Delete a technician record.
        
        Args:
            technician_id: UUID string identifier
            
        Returns:
            bool: True if deleted, False if not found
        """
        if technician_id in self._store:
            del self._store[technician_id]
            return True
        return False
    
    def _seed_data(self):
        """
        Pre-populate the store with 15+ technician records.
        
        LIFECYCLE NOTE:
        Called once during repository initialization (singleton pattern).
        """
        seed_technicians = [
            TechnicianResponse(
                id="tech-001",
                name="John Smith",
                region="North",
                employmentType="Full-Time",
                skills=["Solar O&M", "Inverter Maintenance"],
                status="Active",
                shiftStart="08:00",
                shiftEnd="17:00"
            ),
            TechnicianResponse(
                id="tech-002",
                name="Sarah Johnson",
                region="South",
                employmentType="Full-Time",
                skills=["Electrical L2", "HV Switching"],
                status="Active",
                shiftStart="07:00",
                shiftEnd="16:00"
            ),
            TechnicianResponse(
                id="tech-003",
                name="Michael Chen",
                region="East",
                employmentType="Contract",
                skills=["Wind Turbine", "SCADA"],
                status="Active",
                shiftStart="09:00",
                shiftEnd="18:00"
            ),
            TechnicianResponse(
                id="tech-004",
                name="Emily Davis",
                region="West",
                employmentType="Full-Time",
                skills=["Solar O&M", "Battery Storage"],
                status="Active",
                shiftStart="08:00",
                shiftEnd="17:00"
            ),
            TechnicianResponse(
                id="tech-005",
                name="David Martinez",
                region="North",
                employmentType="Part-Time",
                skills=["Civil Works", "Grid Integration"],
                status="Active",
                shiftStart="10:00",
                shiftEnd="15:00"
            ),
            TechnicianResponse(
                id="tech-006",
                name="Lisa Anderson",
                region="South",
                employmentType="Full-Time",
                skills=["Inverter Maintenance", "SCADA"],
                status="Active",
                shiftStart="08:00",
                shiftEnd="17:00"
            ),
            TechnicianResponse(
                id="tech-007",
                name="Robert Wilson",
                region="East",
                employmentType="Full-Time",
                skills=["HV Switching", "Electrical L2"],
                status="On Leave",
                shiftStart="07:00",
                shiftEnd="16:00"
            ),
            TechnicianResponse(
                id="tech-008",
                name="Jennifer Taylor",
                region="West",
                employmentType="Contract",
                skills=["Solar O&M", "Wind Turbine"],
                status="Active",
                shiftStart="09:00",
                shiftEnd="18:00"
            ),
            TechnicianResponse(
                id="tech-009",
                name="James Brown",
                region="North",
                employmentType="Full-Time",
                skills=["Battery Storage", "Grid Integration"],
                status="Active",
                shiftStart="08:00",
                shiftEnd="17:00"
            ),
            TechnicianResponse(
                id="tech-010",
                name="Patricia Garcia",
                region="South",
                employmentType="Full-Time",
                skills=["SCADA", "Inverter Maintenance"],
                status="Active",
                shiftStart="07:00",
                shiftEnd="16:00"
            ),
            TechnicianResponse(
                id="tech-011",
                name="Christopher Lee",
                region="East",
                employmentType="Part-Time",
                skills=["Civil Works", "Solar O&M"],
                status="Active",
                shiftStart="10:00",
                shiftEnd="15:00"
            ),
            TechnicianResponse(
                id="tech-012",
                name="Maria Rodriguez",
                region="West",
                employmentType="Full-Time",
                skills=["Electrical L2", "HV Switching"],
                status="Active",
                shiftStart="08:00",
                shiftEnd="17:00"
            ),
            TechnicianResponse(
                id="tech-013",
                name="Daniel White",
                region="North",
                employmentType="Contract",
                skills=["Wind Turbine", "Battery Storage"],
                status="Active",
                shiftStart="09:00",
                shiftEnd="18:00"
            ),
            TechnicianResponse(
                id="tech-014",
                name="Linda Harris",
                region="South",
                employmentType="Full-Time",
                skills=["Solar O&M", "Grid Integration"],
                status="Active",
                shiftStart="08:00",
                shiftEnd="17:00"
            ),
            TechnicianResponse(
                id="tech-015",
                name="Thomas Clark",
                region="East",
                employmentType="Full-Time",
                skills=["SCADA", "Inverter Maintenance", "Electrical L2"],
                status="Active",
                shiftStart="07:00",
                shiftEnd="16:00"
            )
        ]
        
        for technician in seed_technicians:
            self._store[technician.id] = technician
