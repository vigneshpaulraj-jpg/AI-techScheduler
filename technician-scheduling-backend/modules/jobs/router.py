"""
Job Router - HTTP endpoints for job operations.

This module defines the FastAPI routes for job management.
"""

from fastapi import APIRouter, Depends, HTTPException, status
from typing import List
from modules.jobs.interfaces import JobServiceInterface
from modules.jobs.schemas import JobResponse, JobCreate, JobUpdate
from core.dependencies import get_job_service

router = APIRouter(prefix="/jobs", tags=["jobs"])


@router.get("", response_model=List[JobResponse], status_code=status.HTTP_200_OK)
def get_jobs(
    service: JobServiceInterface = Depends(get_job_service)
) -> List[JobResponse]:
    """
    Retrieve all jobs.
    
    Returns:
        List[JobResponse]: List of all job records
    """
    return service.get_all_jobs()


@router.get("/{job_id}", response_model=JobResponse, status_code=status.HTTP_200_OK)
def get_job(
    job_id: str,
    service: JobServiceInterface = Depends(get_job_service)
) -> JobResponse:
    """
    Retrieve a job by ID.
    
    Args:
        job_id: UUID string identifier
        
    Returns:
        JobResponse: Job record
        
    Raises:
        HTTPException: 404 if job not found
    """
    job = service.get_job_by_id(job_id)
    if not job:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Job not found"
        )
    return job


@router.post("", response_model=JobResponse, status_code=status.HTTP_201_CREATED)
def create_job(
    job_data: JobCreate,
    service: JobServiceInterface = Depends(get_job_service)
) -> JobResponse:
    """
    Create a new job.
    
    Args:
        job_data: Job creation data
        
    Returns:
        JobResponse: The created job
        
    Raises:
        HTTPException: 422 if validation fails
    """
    return service.create_job(job_data)


@router.put("/{job_id}", response_model=JobResponse, status_code=status.HTTP_200_OK)
def update_job(
    job_id: str,
    job_data: JobUpdate,
    service: JobServiceInterface = Depends(get_job_service)
) -> JobResponse:
    """
    Update an existing job.
    
    Supports partial updates - only provided fields will be updated.
    
    Args:
        job_id: UUID string identifier
        job_data: Job update data (partial updates allowed)
        
    Returns:
        JobResponse: The updated job
        
    Raises:
        HTTPException: 404 if job not found
        HTTPException: 422 if validation fails
    """
    updated_job = service.update_job(job_id, job_data)
    if not updated_job:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Job not found"
        )
    return updated_job


@router.delete("/{job_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_job(
    job_id: str,
    service: JobServiceInterface = Depends(get_job_service)
) -> None:
    """
    Delete a job.
    
    Args:
        job_id: UUID string identifier
        
    Raises:
        HTTPException: 404 if job not found
    """
    deleted = service.delete_job(job_id)
    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Job not found"
        )
