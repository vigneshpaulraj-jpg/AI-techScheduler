"""
Job Repository - Data access layer for job records.

CONTRACT COMPLIANCE: Implements RepositoryInterface[JobResponse]

REPOSITORY LIFECYCLE:
- This repository is expected to be SINGLETON-SCOPED via dependency injection
- The in-memory store is initialized once and shared across all requests
- Multiple repository instances would duplicate seeded data (not recommended)
- Singleton pattern is enforced by @lru_cache in core/dependencies.py

SEED DATE STRATEGY:
- All seed dates are computed relative to today at startup time.
- This ensures jobs always appear in the visible Gantt window regardless
  of when the application is deployed or restarted.
- Offsets are expressed in days from today (negative = past, positive = future).
"""

import datetime
from typing import List, Optional, Dict
from shared.repository import RepositoryInterface
from modules.jobs.schemas import JobResponse


def _d(offset_days: int) -> str:
    """Return an ISO date string offset from today by the given number of days."""
    return (datetime.date.today() + datetime.timedelta(days=offset_days)).isoformat()


class JobRepository(RepositoryInterface[JobResponse]):
    """
    Data access layer for jobs.
    
    MANDATORY: Implements RepositoryInterface[JobResponse]
    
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
        self._store: Dict[str, JobResponse] = {}
        self._seed_data()
    
    def get_all(self) -> List[JobResponse]:
        """
        Retrieve all jobs.
        
        STATE PROTECTION: Returns copies to prevent external mutation.
        
        Returns:
            List[JobResponse]: List of all job records (copies)
        """
        return [job.model_copy() for job in self._store.values()]
    
    def get_by_id(self, job_id: str) -> Optional[JobResponse]:
        """
        Retrieve a job by ID.
        
        STATE PROTECTION: Returns a copy to prevent external mutation.
        
        Args:
            job_id: UUID string identifier
            
        Returns:
            Optional[JobResponse]: Job copy if found, None otherwise
        """
        job = self._store.get(job_id)
        return job.model_copy() if job else None
    
    def create(self, job: JobResponse) -> JobResponse:
        """
        Create a new job record.
        
        STATE PROTECTION: Stores and returns a copy.
        
        Args:
            job: Job entity with ID already generated
            
        Returns:
            JobResponse: The created job (copy)
        """
        # Store a copy to prevent external mutation of stored entity
        self._store[job.id] = job.model_copy()
        # Return a copy to prevent external mutation
        return self._store[job.id].model_copy()
    
    def update(self, job_id: str, job: JobResponse) -> Optional[JobResponse]:
        """
        Update an existing job record.
        
        CONTRACT COMPLIANCE: Standard update method accepting full entity.
        STATE PROTECTION: Stores and returns a copy.
        
        IMPORTANT: Business logic (like status updates) is handled in service layer.
        This method only performs the data persistence operation.
        
        Args:
            job_id: UUID string identifier
            job: Updated job entity
            
        Returns:
            Optional[JobResponse]: Updated job copy if found, None otherwise
        """
        if job_id in self._store:
            # Store a copy to prevent external mutation of stored entity
            self._store[job_id] = job.model_copy()
            # Return a copy to prevent external mutation
            return self._store[job_id].model_copy()
        return None
    
    def delete(self, job_id: str) -> bool:
        """
        Delete a job record.
        
        Args:
            job_id: UUID string identifier
            
        Returns:
            bool: True if deleted, False if not found
        """
        if job_id in self._store:
            del self._store[job_id]
            return True
        return False
    
    def _seed_data(self):
        """
        Pre-populate the store with 20 job records using dynamic dates.

        DATE STRATEGY:
        All scheduledDates are computed relative to today via _d(offset).
        Offsets are chosen so jobs span:
          - Current week  (offsets  0 ..  6)
          - Next week     (offsets  7 .. 13)
          - Next month    (offsets 14 .. 45)
          - Near future   (offsets 46 .. 90)

        This guarantees every job is visible in the Gantt's rolling window
        regardless of when the server starts.

        PRESERVED: all IDs, skills, priorities, statuses, durations, regions.
        """
        seed_jobs = [
            # ── Current week ──────────────────────────────────────────────
            JobResponse(
                id="job-001",
                title="Solar Panel Maintenance - Site A",
                description="Routine maintenance and inspection of solar panels at Site A",
                region="North",
                requiredSkills=["Solar O&M", "Inverter Maintenance"],
                scheduledDate=_d(0),          # today
                estimatedDuration=8,
                priority="High",
                status="Assigned"
            ),
            JobResponse(
                id="job-002",
                title="Wind Turbine Inspection",
                description="Annual safety inspection of wind turbines",
                region="East",
                requiredSkills=["Wind Turbine", "HV Switching"],
                scheduledDate=_d(1),          # tomorrow
                estimatedDuration=12,
                priority="Critical",
                status="Assigned"
            ),
            JobResponse(
                id="job-003",
                title="Electrical System Upgrade",
                description="Upgrade electrical systems to meet new standards",
                region="South",
                requiredSkills=["Electrical L2", "HV Switching"],
                scheduledDate=_d(2),
                estimatedDuration=16,
                priority="High",
                status="Pending"
            ),
            JobResponse(
                id="job-004",
                title="SCADA System Configuration",
                description="Configure and test SCADA monitoring systems",
                region="West",
                requiredSkills=["SCADA", "Grid Integration"],
                scheduledDate=_d(3),
                estimatedDuration=6,
                priority="Medium",
                status="Assigned"
            ),
            JobResponse(
                id="job-005",
                title="Battery Storage Installation",
                description="Install and commission new battery storage units",
                region="North",
                requiredSkills=["Battery Storage", "Electrical L2"],
                scheduledDate=_d(4),
                estimatedDuration=10,
                priority="High",
                status="Pending"
            ),
            # ── Next week ─────────────────────────────────────────────────
            JobResponse(
                id="job-006",
                title="Inverter Replacement",
                description="Replace faulty inverters at multiple sites",
                region="South",
                requiredSkills=["Inverter Maintenance", "Solar O&M"],
                scheduledDate=_d(7),
                estimatedDuration=8,
                priority="Critical",
                status="Assigned"
            ),
            JobResponse(
                id="job-007",
                title="Civil Works - Foundation Repair",
                description="Repair foundation damage at turbine base",
                region="East",
                requiredSkills=["Civil Works"],
                scheduledDate=_d(8),
                estimatedDuration=24,
                priority="High",
                status="Pending"
            ),
            JobResponse(
                id="job-008",
                title="Grid Integration Testing",
                description="Test grid integration and synchronization",
                region="West",
                requiredSkills=["Grid Integration", "SCADA"],
                scheduledDate=_d(9),
                estimatedDuration=4,
                priority="Medium",
                status="Assigned"
            ),
            JobResponse(
                id="job-009",
                title="Solar Panel Cleaning",
                description="Clean solar panels to improve efficiency",
                region="North",
                requiredSkills=["Solar O&M"],
                scheduledDate=_d(10),
                estimatedDuration=6,
                priority="Low",
                status="Pending"
            ),
            JobResponse(
                id="job-010",
                title="HV Switching Maintenance",
                description="Maintenance of high voltage switching equipment",
                region="South",
                requiredSkills=["HV Switching", "Electrical L2"],
                scheduledDate=_d(11),
                estimatedDuration=8,
                priority="High",
                status="Assigned"
            ),
            # ── Next month ────────────────────────────────────────────────
            JobResponse(
                id="job-011",
                title="Wind Turbine Blade Inspection",
                description="Detailed inspection of turbine blades for damage",
                region="East",
                requiredSkills=["Wind Turbine"],
                scheduledDate=_d(14),
                estimatedDuration=10,
                priority="Medium",
                status="Pending"
            ),
            JobResponse(
                id="job-012",
                title="Emergency Repair - Inverter Failure",
                description="Emergency repair of failed inverter at Site B",
                region="West",
                requiredSkills=["Inverter Maintenance", "Electrical L2"],
                scheduledDate=_d(16),
                estimatedDuration=4,
                priority="Critical",
                status="Assigned"
            ),
            JobResponse(
                id="job-013",
                title="Battery Storage Maintenance",
                description="Routine maintenance of battery storage systems",
                region="North",
                requiredSkills=["Battery Storage"],
                scheduledDate=_d(20),
                estimatedDuration=6,
                priority="Medium",
                status="Pending"
            ),
            JobResponse(
                id="job-014",
                title="SCADA Software Update",
                description="Update SCADA software to latest version",
                region="South",
                requiredSkills=["SCADA"],
                scheduledDate=_d(23),
                estimatedDuration=8,
                priority="Low",
                status="Pending"
            ),
            JobResponse(
                id="job-015",
                title="Solar Panel Installation - New Site",
                description="Install solar panels at new construction site",
                region="East",
                requiredSkills=["Solar O&M", "Electrical L2"],
                scheduledDate=_d(28),
                estimatedDuration=16,
                priority="High",
                status="Assigned"
            ),
            # ── Near future ───────────────────────────────────────────────
            JobResponse(
                id="job-016",
                title="Grid Connection Upgrade",
                description="Upgrade grid connection infrastructure",
                region="West",
                requiredSkills=["Grid Integration", "HV Switching"],
                scheduledDate=_d(35),
                estimatedDuration=12,
                priority="High",
                status="Pending"
            ),
            JobResponse(
                id="job-017",
                title="Civil Works - Access Road Repair",
                description="Repair access road to wind farm",
                region="North",
                requiredSkills=["Civil Works"],
                scheduledDate=_d(42),
                estimatedDuration=20,
                priority="Medium",
                status="Pending"
            ),
            JobResponse(
                id="job-018",
                title="Inverter Performance Testing",
                description="Test inverter performance and efficiency",
                region="South",
                requiredSkills=["Inverter Maintenance", "SCADA"],
                scheduledDate=_d(49),
                estimatedDuration=4,
                priority="Low",
                status="Pending"
            ),
            JobResponse(
                id="job-019",
                title="Wind Turbine Gearbox Replacement",
                description="Replace worn gearbox in turbine unit 5",
                region="East",
                requiredSkills=["Wind Turbine"],
                scheduledDate=_d(56),
                estimatedDuration=16,
                priority="Critical",
                status="Assigned"
            ),
            JobResponse(
                id="job-020",
                title="Battery Storage Expansion",
                description="Expand battery storage capacity at Site C",
                region="West",
                requiredSkills=["Battery Storage", "Electrical L2", "Grid Integration"],
                scheduledDate=_d(63),
                estimatedDuration=24,
                priority="High",
                status="Pending"
            ),
        ]

        for job in seed_jobs:
            self._store[job.id] = job
