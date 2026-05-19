"""
BFF Router - HTTP endpoints for aggregated and frontend-translated responses.

TWO GROUPS OF ENDPOINTS:

GROUP 1 — Domain aggregation (/bff/*)
    Return raw domain DTOs.
    Useful for admin tools, debugging, or future non-React clients.

GROUP 2 — Frontend translation (/bff/frontend/*)
    Return frontend-shaped DTOs.
    Designed for the React scheduling UI.
    The frontend store can be initialized directly from these responses.

All endpoints are read-only (GET).
All business logic and validation is handled by domain service layers.
"""

from datetime import datetime
from typing import List

from fastapi import APIRouter, Depends, HTTPException, Query, status

from modules.bff.interfaces import BFFServiceInterface
from modules.bff.schemas import (
    # Group 1 — domain aggregation
    AvailabilitySummaryResponse,
    DashboardResponse,
    JobOverviewResponse,
    TechnicianAssignmentSummary,
    # Group 2 — frontend translation
    FrontendAssignmentResponse,
    FrontendAvailabilitySummaryResponse,
    FrontendDashboardResponse,
    FrontendJobResponse,
)
from core.dependencies import get_bff_service


router = APIRouter(prefix="/bff", tags=["bff"])


# =============================================================================
# GROUP 1 — Domain aggregation endpoints (original, unchanged)
# =============================================================================

@router.get("/dashboard", response_model=DashboardResponse)
def get_dashboard(
    service: BFFServiceInterface = Depends(get_bff_service),
):
    """
    Full dashboard aggregation using raw domain DTOs.

    Returns all scheduling data in a single response:
    - Pre-computed summary statistics
    - All technicians (domain shape)
    - All jobs (domain shape)
    - All assignments (domain shape)
    - All leave records
    - All available skills

    Use /bff/frontend/dashboard for the React-ready version.
    """
    return service.get_dashboard()


@router.get(
    "/technicians/{technician_id}/summary",
    response_model=TechnicianAssignmentSummary,
)
def get_technician_summary(
    technician_id: str,
    service: BFFServiceInterface = Depends(get_bff_service),
):
    """
    Per-technician schedule summary using raw domain DTOs.

    Returns technician profile, assignments enriched with job details,
    and leave records.

    Raises:
        HTTPException: 404 if technician not found
    """
    return service.get_technician_summary(technician_id)


@router.get("/jobs/overview", response_model=List[JobOverviewResponse])
def get_jobs_overview(
    service: BFFServiceInterface = Depends(get_bff_service),
):
    """
    All jobs enriched with assignment and technician details (domain shapes).
    """
    return service.get_jobs_overview()


@router.get("/availability", response_model=AvailabilitySummaryResponse)
def get_availability_summary(
    date: str = Query(
        ...,
        description="Date to check availability for (YYYY-MM-DD)",
        example="2024-02-15",
    ),
    service: BFFServiceInterface = Depends(get_bff_service),
):
    """
    Technician availability summary for a specific date (domain shapes).

    Raises:
        HTTPException: 422 if date format is invalid
    """
    try:
        datetime.fromisoformat(date)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Invalid date format '{date}'. Expected YYYY-MM-DD.",
        )
    return service.get_availability_summary(date)


# =============================================================================
# GROUP 2 — Frontend translation endpoints (/bff/frontend/*)
# =============================================================================

@router.get("/frontend/dashboard", response_model=FrontendDashboardResponse)
def get_frontend_dashboard(
    service: BFFServiceInterface = Depends(get_bff_service),
):
    """
    Frontend-ready full dashboard response.

    Returns all scheduling data translated into React-compatible shapes:

    Technicians include:
    - avatarInitials (computed from name)
    - displayStatus ('Available' | 'Assigned' | 'On Leave', computed from today)
    - displayEmploymentType ('Permanent' | 'Contractor')
    - Preserved: status, employmentType, region

    Jobs include:
    - startDate (mapped from scheduledDate)
    - endDate (derived: scheduledDate + ceil(estimatedDuration/8) - 1 days)
    - effortDays (derived: ceil(estimatedDuration/8))
    - site (alias for region — temporary compatibility)
    - displayStatus ('Assigned' | 'Unassigned')
    - Preserved: scheduledDate, estimatedDuration, region, status, description, priority

    Assignments include:
    - startDate = assignmentDate (single-day allocation)
    - endDate = assignmentDate (single-day allocation)
    - Preserved: assignmentDate, startTime, endTime, status

    Leaves: passed through unchanged (already matches frontend shape).

    Skills: plain string names (not full SkillResponse objects).

    The React store can be initialized directly from this response.
    """
    return service.get_frontend_dashboard()


@router.get("/frontend/jobs", response_model=List[FrontendJobResponse])
def get_frontend_jobs(
    service: BFFServiceInterface = Depends(get_bff_service),
):
    """
    All jobs translated into frontend-friendly shapes.

    Each job includes:
    - startDate, endDate, effortDays (derived from scheduledDate + estimatedDuration)
    - site (alias for region)
    - displayStatus ('Assigned' | 'Unassigned')
    - Preserved domain fields: scheduledDate, estimatedDuration, region, status, etc.
    """
    return service.get_frontend_jobs()


@router.get("/frontend/assignments", response_model=List[FrontendAssignmentResponse])
def get_frontend_assignments(
    service: BFFServiceInterface = Depends(get_bff_service),
):
    """
    All assignments translated into frontend-friendly shapes.

    Each assignment includes:
    - startDate = assignmentDate (for Gantt bar rendering)
    - endDate = assignmentDate (single-day allocation — bar is 1 day wide)
    - Preserved domain fields: assignmentDate, startTime, endTime, status

    IMPORTANT: Assignments are single-day time-window allocations.
    The Gantt bar renders as a 1-day-wide bar on the assignment date.
    startTime and endTime are preserved for future intra-day timeline views.
    """
    return service.get_frontend_assignments()


@router.get(
    "/frontend/availability",
    response_model=FrontendAvailabilitySummaryResponse,
)
def get_frontend_availability(
    date: str = Query(
        ...,
        description="Date to check availability for (YYYY-MM-DD)",
        example="2024-02-15",
    ),
    service: BFFServiceInterface = Depends(get_bff_service),
):
    """
    Technician availability summary with frontend-shaped technician data.

    Returns per-technician availability on the given date.
    Each technician entry includes avatarInitials, displayStatus, etc.

    Designed for the assignment creation flow — helps the scheduler
    quickly identify available technicians with full frontend context.

    Raises:
        HTTPException: 422 if date format is invalid
    """
    try:
        datetime.fromisoformat(date)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Invalid date format '{date}'. Expected YYYY-MM-DD.",
        )
    return service.get_frontend_availability(date)
