"""
Job Service - Business logic layer for job operations.

INSTANCE SAFETY:
- This service is STATELESS (no mutable instance variables except injected dependencies)
- Safe for multiple instantiations per request
- Thread-safe and reentrant
"""

import uuid
from typing import List, Optional
from modules.jobs.interfaces import JobServiceInterface
from modules.jobs.repository import JobRepository
from modules.jobs.schemas import JobResponse, JobCreate, JobUpdate


class JobService(JobServiceInterface):
    """
    Concrete implementation of job service.
    
    STATELESS SERVICE:
    - No mutable state across requests
    - Only holds injected repository dependency
    - Safe for concurrent request handling
    
    BUSINESS LOGIC LAYER:
    - Handles all business-specific operations (like status updates)
    - Uses standard repository contract methods only
    - Does NOT rely on custom repository methods
    """
    
    def __init__(self, repository: JobRepository):
        """
        Initialize service with repository dependency.
        
        Args:
            repository: Job repository instance (injected)
        """
        self.repository = repository
    
    def get_all_jobs(self) -> List[JobResponse]:
        """
        Retrieve all jobs.
        
        Returns:
            List[JobResponse]: List of all job records
        """
        return self.repository.get_all()
    
    def get_job_by_id(self, job_id: str) -> Optional[JobResponse]:
        """
        Retrieve a job by ID.
        
        Args:
            job_id: UUID string identifier
            
        Returns:
            Optional[JobResponse]: Job if found, None otherwise
        """
        return self.repository.get_by_id(job_id)
    
    def create_job(self, job_data: JobCreate) -> JobResponse:
        """
        Create a new job.
        
        BUSINESS LOGIC:
        - Generates UUID for new job
        - Sets initial status to "Pending"
        - Validates data through Pydantic model
        
        Args:
            job_data: Job creation data
            
        Returns:
            JobResponse: The created job
        """
        # Generate UUID for new job
        job_id = str(uuid.uuid4())
        
        # Create job entity with generated ID and default status
        job = JobResponse(
            id=job_id,
            status="Pending",  # Default status for new jobs
            **job_data.model_dump()
        )
        
        # Persist using standard repository contract
        return self.repository.create(job)
    
    def update_job(self, job_id: str, job_data: JobUpdate) -> Optional[JobResponse]:
        """
        Update an existing job.
        
        BUSINESS LOGIC:
        - Fetches existing job
        - Applies partial updates (only provided fields)
        - Validates updated data through Pydantic model
        - Uses standard repository.update() method
        
        Args:
            job_id: UUID string identifier
            job_data: Job update data (partial updates allowed)
            
        Returns:
            Optional[JobResponse]: Updated job if found, None otherwise
        """
        # Fetch existing job
        existing_job = self.repository.get_by_id(job_id)
        if not existing_job:
            return None
        
        # Apply partial updates (only update provided fields)
        update_dict = job_data.model_dump(exclude_unset=True)
        updated_job = existing_job.model_copy(update=update_dict)
        
        # Persist using standard repository contract
        return self.repository.update(job_id, updated_job)
    
    def update_job_status(self, job_id: str, status: str) -> Optional[JobResponse]:
        """
        Update job status.
        
        BUSINESS LOGIC in service layer:
        - Fetches job using repository.get_by_id()
        - Creates updated entity using Pydantic model_copy()
        - Persists using standard repository.update() method
        - Does NOT use custom repository methods
        
        CONTRACT COMPLIANCE:
        This method demonstrates the correct pattern for business-specific updates.
        All business logic is in the service layer, repository only handles persistence.
        
        Args:
            job_id: UUID string identifier
            status: New status value
            
        Returns:
            Optional[JobResponse]: Updated job if found, None otherwise
        """
        # Fetch existing job
        job = self.repository.get_by_id(job_id)
        if not job:
            return None
        
        # Business logic: Create updated job with new status
        updated_job = job.model_copy(update={"status": status})
        
        # Persist using standard repository contract
        return self.repository.update(job_id, updated_job)
    
    def delete_job(self, job_id: str) -> bool:
        """
        Delete a job.
        
        Args:
            job_id: UUID string identifier
            
        Returns:
            bool: True if deleted, False if not found
        """
        return self.repository.delete(job_id)
