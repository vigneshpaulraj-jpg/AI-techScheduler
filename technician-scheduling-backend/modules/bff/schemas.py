"""
BFF Aggregation and Frontend Translation DTOs.

This module contains TWO categories of models:

CATEGORY 1 — Domain aggregation DTOs (existing, unchanged)
    Used by the original /bff/* endpoints.
    Pass domain DTOs directly — no transformation.

CATEGORY 2 — Frontend-oriented DTOs (new)
    Used by the /bff/frontend/* endpoints.
    Translate domain DTOs into shapes the React frontend expects.
    These DTOs exist ONLY in this file — domain models are never modified.

TRANSLATION PRINCIPLES:
    - Domain models are the source of truth for scheduling semantics
    - Frontend DTOs expose BOTH visualization fields AND preserved domain fields
    - No business logic in any DTO — pure data shape definitions
    - All transformation logic lives in BFFService, not here

DOMAIN DECISIONS PRESERVED:
    - Assignments remain single-day time-window allocations
      (assignmentDate + startTime + endTime are preserved alongside startDate/endDate)
    - Job scheduledDate and estimatedDuration are preserved alongside derived fields
    - Backend region is preserved alongside the site compatibility alias
"""

import math
from datetime import date, timedelta
from pydantic import BaseModel, Field, model_validator
from typing import List, Optional

# Domain DTOs — imported for aggregation use only, never modified
from modules.technicians.schemas import TechnicianResponse
from modules.jobs.schemas import JobResponse
from modules.assignments.schemas import AssignmentResponse
from modules.leaves.schemas import LeaveResponse
from modules.skills.schemas import SkillResponse


# =============================================================================
# CATEGORY 1 — Domain aggregation DTOs (original, unchanged)
# =============================================================================

class DashboardStats(BaseModel):
    """
    High-level counts for the dashboard header/summary bar.
    Pre-computed so the frontend doesn't need to count arrays.
    """

    totalTechnicians: int = Field(..., description="Total number of technicians")
    activeTechnicians: int = Field(..., description="Technicians with status 'Active'")
    totalJobs: int = Field(..., description="Total number of jobs")
    assignedJobs: int = Field(..., description="Jobs with status 'Assigned'")
    unassignedJobs: int = Field(..., description="Jobs with status 'Unassigned' or 'Pending'")
    totalAssignments: int = Field(..., description="Total number of assignments")
    activeAssignments: int = Field(..., description="Assignments with status 'Active'")
    techniciansOnLeave: int = Field(
        ..., description="Technicians with at least one active leave record"
    )


class DashboardResponse(BaseModel):
    """
    Full dashboard aggregation response (domain DTOs, no transformation).
    Used by GET /bff/dashboard.
    """

    stats: DashboardStats = Field(..., description="Pre-computed summary statistics")
    technicians: List[TechnicianResponse] = Field(..., description="All technician records")
    jobs: List[JobResponse] = Field(..., description="All job records")
    assignments: List[AssignmentResponse] = Field(..., description="All assignment records")
    leaves: List[LeaveResponse] = Field(..., description="All leave records")
    skills: List[SkillResponse] = Field(..., description="All available skills")


class TechnicianAssignmentEntry(BaseModel):
    """Assignment enriched with job details (domain shapes)."""

    assignment: AssignmentResponse = Field(..., description="The assignment record")
    job: Optional[JobResponse] = Field(None, description="The associated job record")


class TechnicianAssignmentSummary(BaseModel):
    """Per-technician schedule summary (domain shapes)."""

    technician: TechnicianResponse = Field(..., description="Technician profile")
    assignments: List[TechnicianAssignmentEntry] = Field(
        ..., description="Assignments enriched with job details"
    )
    leaves: List[LeaveResponse] = Field(..., description="All leave records for this technician")
    totalAssignments: int = Field(..., description="Total number of assignments")
    activeAssignments: int = Field(..., description="Assignments with status 'Active'")


class JobAssignmentEntry(BaseModel):
    """Assignment enriched with technician details (domain shapes)."""

    assignment: AssignmentResponse = Field(..., description="The assignment record")
    technician: Optional[TechnicianResponse] = Field(None, description="The assigned technician")


class JobOverviewResponse(BaseModel):
    """Per-job assignment overview (domain shapes)."""

    job: JobResponse = Field(..., description="Job details")
    assignments: List[JobAssignmentEntry] = Field(
        ..., description="Assignments enriched with technician details"
    )
    totalAssignments: int = Field(..., description="Total number of assignments for this job")
    activeAssignments: int = Field(..., description="Active assignments for this job")


class TechnicianAvailabilityEntry(BaseModel):
    """Availability status for a single technician on a queried date (domain shapes)."""

    technician: TechnicianResponse = Field(..., description="Technician profile")
    available: bool = Field(..., description="True if no leave and no assignment on the queried date")
    onLeave: bool = Field(..., description="True if technician has a leave record covering the queried date")
    assignedOnDate: bool = Field(..., description="True if technician has an active assignment on the queried date")
    assignmentsOnDate: List[AssignmentResponse] = Field(..., description="Assignments on the queried date")
    leavesOnDate: List[LeaveResponse] = Field(..., description="Leave records covering the queried date")


class AvailabilitySummaryResponse(BaseModel):
    """Availability summary for all technicians on a specific date (domain shapes)."""

    queryDate: str = Field(..., description="The queried date (YYYY-MM-DD)")
    totalTechnicians: int = Field(..., description="Total number of technicians")
    availableCount: int = Field(..., description="Number of technicians available on this date")
    unavailableCount: int = Field(..., description="Number of technicians unavailable on this date")
    technicians: List[TechnicianAvailabilityEntry] = Field(
        ..., description="Per-technician availability details"
    )


# =============================================================================
# CATEGORY 2 — Frontend-oriented DTOs
# =============================================================================
# These DTOs translate domain shapes into what the React frontend expects.
# They expose BOTH frontend-friendly visualization fields AND preserved
# domain precision fields so future UI evolution doesn't require rewrites.
#
# DOMAIN SEMANTICS PRESERVED:
#   - Assignment single-day model: assignmentDate + startTime + endTime kept
#   - Job scheduling fields: scheduledDate + estimatedDuration kept
#   - Backend region kept alongside site alias
#   - Backend employmentType kept alongside translated displayEmploymentType
#   - Backend technician status kept alongside computed displayStatus


class FrontendTechnicianResponse(BaseModel):
    """
    Frontend-oriented technician DTO.

    TRANSLATION APPLIED:
    - avatarInitials: computed from name (frontend-only field)
    - displayStatus: computed from today's assignments + leaves
      ('Available' | 'Assigned' | 'On Leave')
    - displayEmploymentType: vocabulary translation
      ('Full-Time' → 'Permanent', 'Part-Time'/'Contract' → 'Contractor')

    DOMAIN FIELDS PRESERVED:
    - status: original backend value ('Active' | 'Inactive')
    - employmentType: original backend value ('Full-Time' | 'Contract' etc.)
    - region: original backend region value

    NOTE: region is also the only location concept available until a dedicated
    site field is added to the backend Technician domain model.
    """

    # ── Core identity (direct pass-through) ──────────────────────────────────
    id: str = Field(..., description="UUID string identifier")
    name: str = Field(..., description="Technician full name")
    skills: List[str] = Field(..., description="List of skill names")
    shiftStart: str = Field(..., description="Shift start time in 24-hour format (HH:MM)")
    shiftEnd: str = Field(..., description="Shift end time in 24-hour format (HH:MM)")

    # ── Frontend visualization fields (computed/translated) ──────────────────
    avatarInitials: str = Field(
        ...,
        description=(
            "Initials derived from technician name for avatar display. "
            "Computed as first letter of each word, uppercased, max 2 chars."
        ),
    )
    displayStatus: str = Field(
        ...,
        description=(
            "Frontend display status computed from today's assignments and leaves. "
            "Values: 'Available' | 'Assigned' | 'On Leave'. "
            "Priority: On Leave > Assigned > Available."
        ),
    )
    displayEmploymentType: str = Field(
        ...,
        description=(
            "Frontend vocabulary for employment type. "
            "Translated: 'Full-Time' → 'Permanent', "
            "'Part-Time'/'Contract' → 'Contractor'."
        ),
    )

    # ── Preserved domain fields (kept for future UI evolution) ───────────────
    region: str = Field(
        ...,
        description=(
            "Geographic region from backend domain model. "
            "Preserved for filtering and future site-level features."
        ),
    )
    status: str = Field(
        ...,
        description=(
            "Original backend status value ('Active' | 'Inactive'). "
            "Preserved for domain-level filtering. "
            "Use displayStatus for UI rendering."
        ),
    )
    employmentType: str = Field(
        ...,
        description=(
            "Original backend employment type value. "
            "Preserved for domain accuracy. "
            "Use displayEmploymentType for UI rendering."
        ),
    )

    class Config:
        json_schema_extra = {
            "example": {
                "id": "tech-001",
                "name": "Arjun Mehta",
                "skills": ["Solar O&M", "SCADA", "Electrical L2"],
                "shiftStart": "08:00",
                "shiftEnd": "17:00",
                "avatarInitials": "AM",
                "displayStatus": "Available",
                "displayEmploymentType": "Permanent",
                "region": "North",
                "status": "Active",
                "employmentType": "Full-Time",
            }
        }


class FrontendJobResponse(BaseModel):
    """
    Frontend-oriented job DTO.

    TRANSLATION APPLIED:
    - startDate: mapped from scheduledDate (visualization start)
    - endDate: derived as scheduledDate + ceil(estimatedDuration / 8) - 1 days
      (assumes 8-hour workday; for visualization only)
    - effortDays: derived as ceil(estimatedDuration / 8)
    - site: mapped from region as a temporary compatibility alias
      (NOTE: region and site are different concepts — region is a geographic
      category, site is a specific location name. A dedicated site field
      should be added to the backend Job domain model in a future iteration.)
    - displayStatus: simplified to 'Assigned' | 'Unassigned'
      (Pending → Unassigned, In Progress/Completed/Cancelled → Unassigned)

    DOMAIN FIELDS PRESERVED:
    - scheduledDate: original backend scheduling date
    - estimatedDuration: original backend duration in hours
    - region: original backend geographic region
    - status: original backend status with full value set
    - description: original backend description
    - priority: original backend priority

    IMPORTANT: endDate and effortDays are VISUALIZATION APPROXIMATIONS.
    The authoritative scheduling date is scheduledDate.
    The authoritative duration is estimatedDuration (hours).
    """

    # ── Core identity (direct pass-through) ──────────────────────────────────
    id: str = Field(..., description="UUID string identifier")
    title: str = Field(..., description="Job title")
    requiredSkills: List[str] = Field(..., description="List of required skill names")

    # ── Frontend visualization fields (derived/translated) ───────────────────
    site: str = Field(
        ...,
        description=(
            "Temporary compatibility alias for region. "
            "The frontend expects a free-text site name; the backend currently "
            "stores a geographic region category. "
            "TODO: Add a dedicated site field to the backend Job domain model."
        ),
    )
    startDate: str = Field(
        ...,
        description=(
            "Visualization start date mapped from scheduledDate. "
            "Format: YYYY-MM-DD. "
            "Use scheduledDate for authoritative scheduling logic."
        ),
    )
    endDate: str = Field(
        ...,
        description=(
            "Visualization end date derived from scheduledDate + ceil(estimatedDuration/8) - 1 days. "
            "Assumes 8-hour workday. FOR VISUALIZATION ONLY. "
            "Use scheduledDate + estimatedDuration for authoritative scheduling."
        ),
    )
    effortDays: int = Field(
        ...,
        description=(
            "Visualization effort in days derived from ceil(estimatedDuration / 8). "
            "Assumes 8-hour workday. FOR VISUALIZATION ONLY. "
            "Use estimatedDuration (hours) for authoritative scheduling."
        ),
    )
    displayStatus: str = Field(
        ...,
        description=(
            "Simplified frontend status. "
            "Values: 'Assigned' | 'Unassigned'. "
            "Mapping: 'Assigned' → 'Assigned', all others → 'Unassigned'. "
            "Use status for full domain status value."
        ),
    )

    # ── Preserved domain fields (kept for future UI evolution) ───────────────
    scheduledDate: str = Field(
        ...,
        description="Original backend scheduling date (YYYY-MM-DD). Authoritative scheduling field.",
    )
    estimatedDuration: int = Field(
        ...,
        description="Original backend duration in hours. Authoritative duration field.",
    )
    region: str = Field(
        ...,
        description="Original backend geographic region. Preserved for domain accuracy.",
    )
    status: str = Field(
        ...,
        description=(
            "Original backend status with full value set: "
            "Pending | Assigned | In Progress | Completed | Cancelled. "
            "Use displayStatus for simplified UI rendering."
        ),
    )
    description: str = Field(
        ...,
        description="Original backend job description. Available for future detail views.",
    )
    priority: str = Field(
        ...,
        description="Original backend priority: Low | Medium | High | Critical.",
    )

    class Config:
        json_schema_extra = {
            "example": {
                "id": "job-001",
                "title": "Solar Panel Maintenance - Site A",
                "requiredSkills": ["Solar O&M", "Inverter Maintenance"],
                "site": "North",
                "startDate": "2024-02-15",
                "endDate": "2024-02-15",
                "effortDays": 1,
                "displayStatus": "Unassigned",
                "scheduledDate": "2024-02-15",
                "estimatedDuration": 8,
                "region": "North",
                "status": "Pending",
                "description": "Routine maintenance and inspection of solar panels",
                "priority": "High",
            }
        }


class FrontendAssignmentResponse(BaseModel):
    """
    Frontend-oriented assignment DTO.

    DOMAIN SEMANTICS PRESERVED:
    Assignments are single-day time-window allocations.
    The backend model (assignmentDate + startTime + endTime) is the
    authoritative scheduling representation and is preserved in full.

    TRANSLATION APPLIED:
    - startDate: mapped from assignmentDate (for Gantt bar rendering)
    - endDate: mapped from assignmentDate (same day — single-day allocation)
      The Gantt bar will render as a 1-day-wide bar on the assignment date.

    IMPORTANT: The frontend Gantt chart renders bars using startDate/endDate.
    For single-day assignments, both are the same date. This correctly
    represents the backend's single-day allocation semantics.

    DOMAIN FIELDS PRESERVED:
    - assignmentDate: original backend scheduling date
    - startTime: precise time-window start (HH:MM)
    - endTime: precise time-window end (HH:MM)
    - status: assignment lifecycle status

    These preserved fields enable future UI improvements such as:
    - Intra-day timeline views
    - Time-window conflict visualization
    - Scheduling precision displays
    """

    # ── Core identity (direct pass-through) ──────────────────────────────────
    id: str = Field(..., description="UUID string identifier")
    jobId: str = Field(..., description="UUID string of the assigned job")
    technicianId: str = Field(..., description="UUID string of the assigned technician")

    # ── Frontend visualization fields (mapped from domain) ───────────────────
    startDate: str = Field(
        ...,
        description=(
            "Gantt visualization start date. "
            "Mapped from assignmentDate. "
            "For single-day assignments, startDate == endDate == assignmentDate."
        ),
    )
    endDate: str = Field(
        ...,
        description=(
            "Gantt visualization end date. "
            "Mapped from assignmentDate (same day). "
            "Single-day allocation: endDate == startDate == assignmentDate."
        ),
    )

    # ── Preserved domain fields (kept for scheduling precision) ──────────────
    assignmentDate: str = Field(
        ...,
        description=(
            "Original backend assignment date (YYYY-MM-DD). "
            "Authoritative scheduling date. "
            "Use this for all scheduling logic."
        ),
    )
    startTime: str = Field(
        ...,
        description=(
            "Precise time-window start in 24-hour format (HH:MM). "
            "Preserved for future intra-day timeline views and conflict detection."
        ),
    )
    endTime: str = Field(
        ...,
        description=(
            "Precise time-window end in 24-hour format (HH:MM). "
            "Preserved for future intra-day timeline views and conflict detection."
        ),
    )
    status: str = Field(
        ...,
        description="Assignment lifecycle status: Active | Completed | Cancelled.",
    )

    class Config:
        json_schema_extra = {
            "example": {
                "id": "assign-001",
                "jobId": "job-001",
                "technicianId": "tech-001",
                "startDate": "2024-02-15",
                "endDate": "2024-02-15",
                "assignmentDate": "2024-02-15",
                "startTime": "08:00",
                "endTime": "12:00",
                "status": "Active",
            }
        }


# =============================================================================
# Frontend dashboard stats — uses simplified display counts
# =============================================================================

class FrontendDashboardStats(BaseModel):
    """
    Frontend-oriented dashboard statistics.
    Uses displayStatus counts rather than domain status counts.
    """

    totalTechnicians: int = Field(..., description="Total number of technicians")
    availableTechnicians: int = Field(
        ..., description="Technicians with displayStatus 'Available' today"
    )
    assignedTechnicians: int = Field(
        ..., description="Technicians with displayStatus 'Assigned' today"
    )
    techniciansOnLeave: int = Field(
        ..., description="Technicians with displayStatus 'On Leave' today"
    )
    totalJobs: int = Field(..., description="Total number of jobs")
    assignedJobs: int = Field(..., description="Jobs with displayStatus 'Assigned'")
    unassignedJobs: int = Field(..., description="Jobs with displayStatus 'Unassigned'")
    totalAssignments: int = Field(..., description="Total number of assignments")
    activeAssignments: int = Field(..., description="Assignments with status 'Active'")


# =============================================================================
# Frontend aggregation DTOs — compose frontend-shaped entities
# =============================================================================

class FrontendDashboardResponse(BaseModel):
    """
    Frontend-oriented full dashboard response.

    Used by GET /bff/frontend/dashboard.
    All arrays contain frontend-shaped DTOs, not raw domain DTOs.

    The frontend store can be initialized directly from this response
    without any client-side transformation.
    """

    stats: FrontendDashboardStats = Field(
        ..., description="Frontend-oriented summary statistics"
    )
    technicians: List[FrontendTechnicianResponse] = Field(
        ..., description="All technicians with frontend-friendly fields"
    )
    jobs: List[FrontendJobResponse] = Field(
        ..., description="All jobs with frontend-friendly fields"
    )
    assignments: List[FrontendAssignmentResponse] = Field(
        ..., description="All assignments with frontend-friendly fields"
    )
    leaves: List[LeaveResponse] = Field(
        ...,
        description=(
            "All leave records. "
            "LeaveResponse is used directly — it already matches the frontend shape."
        ),
    )
    skills: List[str] = Field(
        ...,
        description=(
            "Skill names as plain strings. "
            "Frontend only needs names, not full SkillResponse objects."
        ),
    )


class FrontendTechnicianAvailabilityEntry(BaseModel):
    """
    Frontend-oriented availability entry for a single technician.
    Uses FrontendTechnicianResponse so the frontend gets avatarInitials etc.
    """

    technician: FrontendTechnicianResponse = Field(..., description="Frontend technician profile")
    available: bool = Field(..., description="True if no leave and no assignment on the queried date")
    onLeave: bool = Field(..., description="True if technician has a leave record covering the queried date")
    assignedOnDate: bool = Field(..., description="True if technician has an active assignment on the queried date")
    assignmentsOnDate: List[FrontendAssignmentResponse] = Field(
        ..., description="Frontend-shaped assignments on the queried date"
    )
    leavesOnDate: List[LeaveResponse] = Field(
        ..., description="Leave records covering the queried date"
    )


class FrontendAvailabilitySummaryResponse(BaseModel):
    """Frontend-oriented availability summary."""

    queryDate: str = Field(..., description="The queried date (YYYY-MM-DD)")
    totalTechnicians: int = Field(..., description="Total number of technicians")
    availableCount: int = Field(..., description="Number of technicians available on this date")
    unavailableCount: int = Field(..., description="Number of technicians unavailable on this date")
    technicians: List[FrontendTechnicianAvailabilityEntry] = Field(
        ..., description="Per-technician availability details with frontend-shaped data"
    )
