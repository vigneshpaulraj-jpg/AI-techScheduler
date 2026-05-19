"""
Leave Router - HTTP endpoints for leave operations.

This module defines the FastAPI router for leave-related endpoints.
"""

from fastapi import APIRouter, Depends, HTTPException, status
from typing import List
from modules.leaves.interfaces import LeaveServiceInterface
from modules.leaves.schemas import LeaveResponse, LeaveCreate
from core.dependencies import get_leave_service


router = APIRouter(prefix="/leaves", tags=["leaves"])


@router.get("", response_model=List[LeaveResponse])
def get_leaves(
    service: LeaveServiceInterface = Depends(get_leave_service)
):
    """
    Retrieve all leave records.
    
    Returns:
        List[LeaveResponse]: List of all leave records
    """
    return service.get_all_leaves()


@router.get("/{leave_id}", response_model=LeaveResponse)
def get_leave(
    leave_id: str,
    service: LeaveServiceInterface = Depends(get_leave_service)
):
    """
    Retrieve a specific leave record by ID.
    
    Args:
        leave_id: UUID string identifier
        
    Returns:
        LeaveResponse: The leave record
        
    Raises:
        HTTPException: 404 if leave not found
    """
    leave = service.get_leave_by_id(leave_id)
    if not leave:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Leave record not found"
        )
    return leave


@router.post("", response_model=LeaveResponse, status_code=status.HTTP_201_CREATED)
def create_leave(
    leave_data: LeaveCreate,
    service: LeaveServiceInterface = Depends(get_leave_service)
):
    """
    Create a new leave record.
    
    Args:
        leave_data: Leave creation data
        
    Returns:
        LeaveResponse: The created leave record
        
    Raises:
        HTTPException: 422 if validation fails
    """
    return service.create_leave(leave_data)


@router.get("/technician/{technician_id}", response_model=List[LeaveResponse])
def get_leaves_by_technician(
    technician_id: str,
    service: LeaveServiceInterface = Depends(get_leave_service)
):
    """
    Get all leave records for a specific technician.
    
    Args:
        technician_id: UUID string of the technician
        
    Returns:
        List[LeaveResponse]: List of leave records for the technician
    """
    return service.get_leaves_by_technician(technician_id)


@router.delete("/{leave_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_leave(
    leave_id: str,
    service: LeaveServiceInterface = Depends(get_leave_service)
):
    """
    Delete a leave record.
    
    Args:
        leave_id: UUID string identifier
        
    Raises:
        HTTPException: 404 if leave not found
    """
    deleted = service.delete_leave(leave_id)
    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Leave record not found"
        )
