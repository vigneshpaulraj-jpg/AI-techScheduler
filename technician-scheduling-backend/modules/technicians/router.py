"""
Technician Router - HTTP endpoints for technician operations.

This module defines the FastAPI routes for technician management.
"""

from fastapi import APIRouter, Depends, HTTPException, status
from typing import List
from modules.technicians.interfaces import TechnicianServiceInterface
from modules.technicians.schemas import TechnicianResponse
from core.dependencies import get_technician_service

router = APIRouter(prefix="/technicians", tags=["technicians"])


@router.get("", response_model=List[TechnicianResponse], status_code=status.HTTP_200_OK)
def get_technicians(
    service: TechnicianServiceInterface = Depends(get_technician_service)
) -> List[TechnicianResponse]:
    """
    Retrieve all technicians.
    
    Returns:
        List[TechnicianResponse]: List of all technician records
    """
    return service.get_all_technicians()


@router.get("/{technician_id}", response_model=TechnicianResponse, status_code=status.HTTP_200_OK)
def get_technician(
    technician_id: str,
    service: TechnicianServiceInterface = Depends(get_technician_service)
) -> TechnicianResponse:
    """
    Retrieve a technician by ID.
    
    Args:
        technician_id: UUID string identifier
        
    Returns:
        TechnicianResponse: Technician record
        
    Raises:
        HTTPException: 404 if technician not found
    """
    technician = service.get_technician_by_id(technician_id)
    if not technician:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Technician not found"
        )
    return technician
