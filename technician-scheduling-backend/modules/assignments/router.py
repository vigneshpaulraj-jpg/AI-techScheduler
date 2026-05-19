"""
Assignment Router - HTTP endpoints for assignment operations.

This module defines the FastAPI router for assignment-related endpoints.
All business logic and validation is handled by the service layer.
"""

from fastapi import APIRouter, Depends, HTTPException, status
from typing import List

from modules.assignments.interfaces import AssignmentServiceInterface
from modules.assignments.schemas import AssignmentCreate, AssignmentResponse
from core.dependencies import get_assignment_service


router = APIRouter(prefix="/assignments", tags=["assignments"])


@router.get("", response_model=List[AssignmentResponse])
def get_assignments(
    service: AssignmentServiceInterface = Depends(get_assignment_service),
):
    """
    Retrieve all assignments.

    Returns:
        List[AssignmentResponse]: List of all assignment records
    """
    return service.get_all_assignments()


@router.get("/technician/{technician_id}", response_model=List[AssignmentResponse])
def get_assignments_by_technician(
    technician_id: str,
    service: AssignmentServiceInterface = Depends(get_assignment_service),
):
    """
    Get all assignments for a specific technician.

    Args:
        technician_id: UUID string of the technician

    Returns:
        List[AssignmentResponse]: Assignments for the technician
    """
    return service.get_assignments_by_technician(technician_id)


@router.get("/{assignment_id}", response_model=AssignmentResponse)
def get_assignment(
    assignment_id: str,
    service: AssignmentServiceInterface = Depends(get_assignment_service),
):
    """
    Retrieve a specific assignment by ID.

    Args:
        assignment_id: UUID string identifier

    Returns:
        AssignmentResponse: The assignment record

    Raises:
        HTTPException: 404 if assignment not found
    """
    assignment = service.get_assignment_by_id(assignment_id)
    if not assignment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Assignment '{assignment_id}' not found.",
        )
    return assignment


@router.post(
    "",
    response_model=AssignmentResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_assignment(
    assignment_data: AssignmentCreate,
    service: AssignmentServiceInterface = Depends(get_assignment_service),
):
    """
    Create a new assignment with full validation.

    Validation performed by service layer:
    - Technician must exist
    - Job must exist and be assignable
    - Technician must have required skills
    - Technician must not be on leave
    - No time overlap with existing assignments

    Args:
        assignment_data: Assignment creation data

    Returns:
        AssignmentResponse: The created assignment

    Raises:
        HTTPException: 404 if technician or job not found
        HTTPException: 400 if skill mismatch or invalid job state
        HTTPException: 409 if time overlap or leave conflict
        HTTPException: 422 if request body validation fails
    """
    # HTTPExceptions from service layer propagate directly to the client
    return service.create_assignment(assignment_data)


@router.delete("/{assignment_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_assignment(
    assignment_id: str,
    service: AssignmentServiceInterface = Depends(get_assignment_service),
):
    """
    Delete an assignment.

    Also updates job status to 'Unassigned' if no active assignments remain.

    Args:
        assignment_id: UUID string identifier

    Raises:
        HTTPException: 404 if assignment not found
    """
    deleted = service.delete_assignment(assignment_id)
    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Assignment '{assignment_id}' not found.",
        )
