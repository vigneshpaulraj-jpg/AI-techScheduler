"""
Job Service Interface - Abstract contract for job operations.

This interface defines the public API for the job service.
Other modules depend on this interface, NOT the concrete implementation.
"""

from abc import ABC, abstractmethod
from typing import List, Optional
from modules.jobs.schemas import JobResponse, JobCreate, JobUpdate


class JobServiceInterface(ABC):
    """
    Abstract interface for job service operations.
    
    This interface enables:
    - Loose coupling between modules
    - Easy mocking for unit tests
    - Future microservice extraction
    """
    
    @abstractmethod
    def get_all_jobs(self) -> List[JobResponse]:
        """
        Retrieve all jobs.
        
        Returns:
            List[JobResponse]: List of all job records
        """
        pass
    
    @abstractmethod
    def get_job_by_id(self, job_id: str) -> Optional[JobResponse]:
        """
        Retrieve a job by ID.
        
        Args:
            job_id: UUID string identifier
            
        Returns:
            Optional[JobResponse]: Job if found, None otherwise
        """
        pass
    
    @abstractmethod
    def create_job(self, job_data: JobCreate) -> JobResponse:
        """
        Create a new job.
        
        Args:
            job_data: Job creation data
            
        Returns:
            JobResponse: The created job
        """
        pass
    
    @abstractmethod
    def update_job(self, job_id: str, job_data: JobUpdate) -> Optional[JobResponse]:
        """
        Update an existing job.
        
        Args:
            job_id: UUID string identifier
            job_data: Job update data (partial updates allowed)
            
        Returns:
            Optional[JobResponse]: Updated job if found, None otherwise
        """
        pass
    
    @abstractmethod
    def update_job_status(self, job_id: str, status: str) -> Optional[JobResponse]:
        """
        Update job status.
        
        This is a convenience method for status-only updates.
        
        Args:
            job_id: UUID string identifier
            status: New status value
            
        Returns:
            Optional[JobResponse]: Updated job if found, None otherwise
        """
        pass
    
    @abstractmethod
    def delete_job(self, job_id: str) -> bool:
        """
        Delete a job.
        
        Args:
            job_id: UUID string identifier
            
        Returns:
            bool: True if deleted, False if not found
        """
        pass
