"""
BFF Service - Aggregation and frontend translation layer.

STRICT RULES:
- MUST NOT access any repository directly
- MUST NOT contain business logic or validation
- MUST call other modules via service interfaces ONLY
- MUST remain stateless

TWO RESPONSIBILITIES:

1. DOMAIN AGGREGATION (original methods)
   Fetch and compose domain DTOs without transformation.
   Used by /bff/* endpoints.

2. FRONTEND TRANSLATION (new methods)
   Fetch domain DTOs, apply field-level translations, return frontend DTOs.
   Used by /bff/frontend/* endpoints.
   Translation rules are documented per-method.

TRANSLATION PRINCIPLES:
- Domain models are never modified
- All transformation is pure data mapping (no business logic)
- Both visualization fields AND domain precision fields are preserved
- Transformation helpers are private methods of this class

INSTANCE SAFETY:
- This service is STATELESS (no mutable instance variables beyond injected deps)
- Safe for multiple instantiations per request
- Thread-safe and reentrant
"""

import math
from datetime import date, timedelta
from typing import Dict, List, Optional

from fastapi import HTTPException, status

from modules.bff.interfaces import BFFServiceInterface
from modules.bff.schemas import (
    # Domain aggregation DTOs
    AvailabilitySummaryResponse,
    DashboardResponse,
    DashboardStats,
    JobAssignmentEntry,
    JobOverviewResponse,
    TechnicianAssignmentEntry,
    TechnicianAssignmentSummary,
    TechnicianAvailabilityEntry,
    # Frontend translation DTOs
    FrontendAssignmentResponse,
    FrontendAvailabilitySummaryResponse,
    FrontendDashboardResponse,
    FrontendDashboardStats,
    FrontendJobResponse,
    FrontendTechnicianAvailabilityEntry,
    FrontendTechnicianResponse,
)

# Cross-module dependencies — interfaces ONLY, never concrete implementations
from modules.technicians.interfaces import TechnicianServiceInterface
from modules.technicians.schemas import TechnicianResponse
from modules.jobs.interfaces import JobServiceInterface
from modules.jobs.schemas import JobResponse
from modules.assignments.interfaces import AssignmentServiceInterface
from modules.assignments.schemas import AssignmentResponse
from modules.leaves.interfaces import LeaveServiceInterface
from modules.leaves.schemas import LeaveResponse
from modules.skills.interfaces import SkillServiceInterface

from shared.utils import check_date_overlap

# Workday hours assumption for effortDays derivation
_HOURS_PER_WORKDAY = 8


class BFFService(BFFServiceInterface):
    """
    Concrete implementation of BFF aggregation and translation service.
    """

    def __init__(
        self,
        technician_service: TechnicianServiceInterface,
        job_service: JobServiceInterface,
        assignment_service: AssignmentServiceInterface,
        leave_service: LeaveServiceInterface,
        skill_service: SkillServiceInterface,
    ):
        self.technician_service = technician_service
        self.job_service = job_service
        self.assignment_service = assignment_service
        self.leave_service = leave_service
        self.skill_service = skill_service

    # =========================================================================
    # GROUP 1 — Domain aggregation (original, unchanged)
    # =========================================================================

    def get_dashboard(self) -> DashboardResponse:
        """Aggregate full dashboard using raw domain DTOs."""
        technicians = self.technician_service.get_all_technicians()
        jobs = self.job_service.get_all_jobs()
        assignments = self.assignment_service.get_all_assignments()
        leaves = self.leave_service.get_all_leaves()
        skills = self.skill_service.get_all_skills()

        active_technicians = sum(1 for t in technicians if t.status == "Active")
        assigned_jobs = sum(1 for j in jobs if j.status == "Assigned")
        unassigned_jobs = sum(1 for j in jobs if j.status in ("Unassigned", "Pending"))
        active_assignments = sum(1 for a in assignments if a.status == "Active")
        technician_ids_on_leave = {lv.technicianId for lv in leaves}

        stats = DashboardStats(
            totalTechnicians=len(technicians),
            activeTechnicians=active_technicians,
            totalJobs=len(jobs),
            assignedJobs=assigned_jobs,
            unassignedJobs=unassigned_jobs,
            totalAssignments=len(assignments),
            activeAssignments=active_assignments,
            techniciansOnLeave=len(technician_ids_on_leave),
        )

        return DashboardResponse(
            stats=stats,
            technicians=technicians,
            jobs=jobs,
            assignments=assignments,
            leaves=leaves,
            skills=skills,
        )

    def get_technician_summary(self, technician_id: str) -> TechnicianAssignmentSummary:
        """Aggregate per-technician schedule summary using raw domain DTOs."""
        technician = self.technician_service.get_technician_by_id(technician_id)
        if not technician:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Technician '{technician_id}' not found.",
            )

        assignments = self.assignment_service.get_assignments_by_technician(technician_id)
        all_jobs = self.job_service.get_all_jobs()
        job_lookup = {j.id: j for j in all_jobs}

        enriched = [
            TechnicianAssignmentEntry(assignment=a, job=job_lookup.get(a.jobId))
            for a in assignments
        ]

        leaves = self.leave_service.get_leaves_by_technician(technician_id)
        active_count = sum(1 for a in assignments if a.status == "Active")

        return TechnicianAssignmentSummary(
            technician=technician,
            assignments=enriched,
            leaves=leaves,
            totalAssignments=len(assignments),
            activeAssignments=active_count,
        )

    def get_jobs_overview(self) -> List[JobOverviewResponse]:
        """Aggregate all jobs with assignment details using raw domain DTOs."""
        jobs = self.job_service.get_all_jobs()
        all_assignments = self.assignment_service.get_all_assignments()
        all_technicians = self.technician_service.get_all_technicians()

        technician_lookup = {t.id: t for t in all_technicians}
        assignments_by_job: Dict[str, List[AssignmentResponse]] = {}
        for a in all_assignments:
            assignments_by_job.setdefault(a.jobId, []).append(a)

        overviews = []
        for job in jobs:
            job_assignments = assignments_by_job.get(job.id, [])
            enriched = [
                JobAssignmentEntry(
                    assignment=a,
                    technician=technician_lookup.get(a.technicianId),
                )
                for a in job_assignments
            ]
            active_count = sum(1 for a in job_assignments if a.status == "Active")
            overviews.append(
                JobOverviewResponse(
                    job=job,
                    assignments=enriched,
                    totalAssignments=len(job_assignments),
                    activeAssignments=active_count,
                )
            )
        return overviews

    def get_availability_summary(self, query_date: str) -> AvailabilitySummaryResponse:
        """Aggregate technician availability using raw domain DTOs."""
        technicians = self.technician_service.get_all_technicians()
        all_assignments = self.assignment_service.get_all_assignments()
        all_leaves = self.leave_service.get_all_leaves()

        assignments_by_tech: Dict[str, List[AssignmentResponse]] = {}
        for a in all_assignments:
            assignments_by_tech.setdefault(a.technicianId, []).append(a)

        leaves_by_tech: Dict[str, List[LeaveResponse]] = {}
        for lv in all_leaves:
            leaves_by_tech.setdefault(lv.technicianId, []).append(lv)

        entries = []
        for technician in technicians:
            tech_assignments = assignments_by_tech.get(technician.id, [])
            tech_leaves = leaves_by_tech.get(technician.id, [])

            assignments_on_date = [
                a for a in tech_assignments
                if a.assignmentDate == query_date and a.status != "Cancelled"
            ]
            leaves_on_date = [
                lv for lv in tech_leaves
                if check_date_overlap(query_date, query_date, lv.startDate, lv.endDate)
            ]

            on_leave = len(leaves_on_date) > 0
            assigned_on_date = len(assignments_on_date) > 0
            available = not on_leave and not assigned_on_date

            entries.append(
                TechnicianAvailabilityEntry(
                    technician=technician,
                    available=available,
                    onLeave=on_leave,
                    assignedOnDate=assigned_on_date,
                    assignmentsOnDate=assignments_on_date,
                    leavesOnDate=leaves_on_date,
                )
            )

        available_count = sum(1 for e in entries if e.available)
        return AvailabilitySummaryResponse(
            queryDate=query_date,
            totalTechnicians=len(technicians),
            availableCount=available_count,
            unavailableCount=len(entries) - available_count,
            technicians=entries,
        )

    # =========================================================================
    # GROUP 2 — Frontend translation (new /bff/frontend/* methods)
    # =========================================================================

    def get_frontend_dashboard(self) -> FrontendDashboardResponse:
        """
        Aggregate and translate full dashboard into frontend-shaped DTOs.

        AGGREGATION FLOW:
        1. Fetch all domain data via service interfaces
        2. Build lookup structures for O(n) joins
        3. Determine today's date for displayStatus computation
        4. Translate each entity using private helper methods
        5. Compute frontend-oriented stats
        6. Compose and return FrontendDashboardResponse

        NO business logic — pure data fetch, translation, and composition.
        """
        # Fetch all domain data
        technicians = self.technician_service.get_all_technicians()
        jobs = self.job_service.get_all_jobs()
        assignments = self.assignment_service.get_all_assignments()
        leaves = self.leave_service.get_all_leaves()
        skills = self.skill_service.get_all_skills()

        today_str = date.today().isoformat()

        # Build lookup structures for O(n) status computation
        assignments_by_tech = self._group_by(assignments, lambda a: a.technicianId)
        leaves_by_tech = self._group_by(leaves, lambda lv: lv.technicianId)

        # Translate each entity
        frontend_technicians = [
            self._translate_technician(t, assignments_by_tech, leaves_by_tech, today_str)
            for t in technicians
        ]
        frontend_jobs = [self._translate_job(j) for j in jobs]
        frontend_assignments = [self._translate_assignment(a) for a in assignments]

        # Skill names only — frontend uses plain strings
        skill_names = [s.name for s in skills]

        # Compute frontend-oriented stats using translated display values
        display_status_counts = {
            "Available": sum(1 for t in frontend_technicians if t.displayStatus == "Available"),
            "Assigned": sum(1 for t in frontend_technicians if t.displayStatus == "Assigned"),
            "On Leave": sum(1 for t in frontend_technicians if t.displayStatus == "On Leave"),
        }
        assigned_jobs_count = sum(1 for j in frontend_jobs if j.displayStatus == "Assigned")
        unassigned_jobs_count = sum(1 for j in frontend_jobs if j.displayStatus == "Unassigned")
        active_assignments_count = sum(1 for a in assignments if a.status == "Active")

        stats = FrontendDashboardStats(
            totalTechnicians=len(technicians),
            availableTechnicians=display_status_counts["Available"],
            assignedTechnicians=display_status_counts["Assigned"],
            techniciansOnLeave=display_status_counts["On Leave"],
            totalJobs=len(jobs),
            assignedJobs=assigned_jobs_count,
            unassignedJobs=unassigned_jobs_count,
            totalAssignments=len(assignments),
            activeAssignments=active_assignments_count,
        )

        return FrontendDashboardResponse(
            stats=stats,
            technicians=frontend_technicians,
            jobs=frontend_jobs,
            assignments=frontend_assignments,
            leaves=leaves,
            skills=skill_names,
        )

    def get_frontend_jobs(self) -> List[FrontendJobResponse]:
        """Return all jobs translated into frontend-shaped DTOs."""
        jobs = self.job_service.get_all_jobs()
        return [self._translate_job(j) for j in jobs]

    def get_frontend_assignments(self) -> List[FrontendAssignmentResponse]:
        """Return all assignments translated into frontend-shaped DTOs."""
        assignments = self.assignment_service.get_all_assignments()
        return [self._translate_assignment(a) for a in assignments]

    def get_frontend_availability(
        self, query_date: str
    ) -> FrontendAvailabilitySummaryResponse:
        """
        Return technician availability with frontend-shaped technician DTOs.

        Uses the same availability logic as get_availability_summary but
        wraps technicians in FrontendTechnicianResponse.
        """
        technicians = self.technician_service.get_all_technicians()
        all_assignments = self.assignment_service.get_all_assignments()
        all_leaves = self.leave_service.get_all_leaves()

        today_str = date.today().isoformat()

        assignments_by_tech = self._group_by(all_assignments, lambda a: a.technicianId)
        leaves_by_tech = self._group_by(all_leaves, lambda lv: lv.technicianId)

        entries = []
        for technician in technicians:
            tech_assignments = assignments_by_tech.get(technician.id, [])
            tech_leaves = leaves_by_tech.get(technician.id, [])

            assignments_on_date = [
                a for a in tech_assignments
                if a.assignmentDate == query_date and a.status != "Cancelled"
            ]
            leaves_on_date = [
                lv for lv in tech_leaves
                if check_date_overlap(query_date, query_date, lv.startDate, lv.endDate)
            ]

            on_leave = len(leaves_on_date) > 0
            assigned_on_date = len(assignments_on_date) > 0
            available = not on_leave and not assigned_on_date

            frontend_tech = self._translate_technician(
                technician, assignments_by_tech, leaves_by_tech, today_str
            )
            frontend_assignments_on_date = [
                self._translate_assignment(a) for a in assignments_on_date
            ]

            entries.append(
                FrontendTechnicianAvailabilityEntry(
                    technician=frontend_tech,
                    available=available,
                    onLeave=on_leave,
                    assignedOnDate=assigned_on_date,
                    assignmentsOnDate=frontend_assignments_on_date,
                    leavesOnDate=leaves_on_date,
                )
            )

        available_count = sum(1 for e in entries if e.available)
        return FrontendAvailabilitySummaryResponse(
            queryDate=query_date,
            totalTechnicians=len(technicians),
            availableCount=available_count,
            unavailableCount=len(entries) - available_count,
            technicians=entries,
        )

    # =========================================================================
    # Private translation helpers
    # =========================================================================
    # These methods perform pure field-level mapping.
    # No business logic. No validation. No side effects.

    def _translate_technician(
        self,
        technician: TechnicianResponse,
        assignments_by_tech: Dict[str, List[AssignmentResponse]],
        leaves_by_tech: Dict[str, List[LeaveResponse]],
        today_str: str,
    ) -> FrontendTechnicianResponse:
        """
        Translate a domain TechnicianResponse into a FrontendTechnicianResponse.

        TRANSLATIONS:
        - avatarInitials: first letter of each word in name, uppercased, max 2 chars
        - displayStatus: computed from today's assignments and leaves
          Priority: On Leave > Assigned > Available
        - displayEmploymentType: vocabulary mapping
          'Full-Time' → 'Permanent'
          'Part-Time' → 'Contractor'
          'Contract'  → 'Contractor'
          anything else → passed through unchanged

        PRESERVED:
        - status (original backend value)
        - employmentType (original backend value)
        - region (original backend value)
        """
        # Compute avatarInitials from name words
        words = technician.name.strip().split()
        initials = "".join(w[0].upper() for w in words if w)[:2]

        # Compute displayStatus from today's data
        tech_leaves = leaves_by_tech.get(technician.id, [])
        tech_assignments = assignments_by_tech.get(technician.id, [])

        has_leave_today = any(
            check_date_overlap(today_str, today_str, lv.startDate, lv.endDate)
            for lv in tech_leaves
        )
        has_assignment_today = any(
            a.assignmentDate == today_str and a.status == "Active"
            for a in tech_assignments
        )

        if has_leave_today:
            display_status = "On Leave"
        elif has_assignment_today:
            display_status = "Assigned"
        else:
            display_status = "Available"

        # Translate employment type vocabulary
        employment_map = {
            "Full-Time": "Permanent",
            "Part-Time": "Contractor",
            "Contract": "Contractor",
        }
        display_employment_type = employment_map.get(
            technician.employmentType, technician.employmentType
        )

        return FrontendTechnicianResponse(
            id=technician.id,
            name=technician.name,
            skills=technician.skills,
            shiftStart=technician.shiftStart,
            shiftEnd=technician.shiftEnd,
            avatarInitials=initials,
            displayStatus=display_status,
            displayEmploymentType=display_employment_type,
            # Preserved domain fields
            region=technician.region,
            status=technician.status,
            employmentType=technician.employmentType,
        )

    def _translate_job(self, job: JobResponse) -> FrontendJobResponse:
        """
        Translate a domain JobResponse into a FrontendJobResponse.

        TRANSLATIONS:
        - startDate: mapped from scheduledDate
        - endDate: derived as scheduledDate + (ceil(estimatedDuration / 8) - 1) days
          Assumes 8-hour workday. FOR VISUALIZATION ONLY.
          Minimum 1 day (endDate >= startDate always).
        - effortDays: ceil(estimatedDuration / 8), minimum 1
        - site: mapped from region (temporary compatibility alias)
          NOTE: region and site are different concepts. A dedicated site field
          should be added to the backend Job domain model in a future iteration.
        - displayStatus: 'Assigned' if status == 'Assigned', else 'Unassigned'

        PRESERVED:
        - scheduledDate, estimatedDuration, region, status, description, priority
        """
        effort_days = max(1, math.ceil(job.estimatedDuration / _HOURS_PER_WORKDAY))

        # Derive endDate from scheduledDate + (effortDays - 1)
        start = date.fromisoformat(job.scheduledDate)
        end = start + timedelta(days=effort_days - 1)
        end_date_str = end.isoformat()

        display_status = "Assigned" if job.status == "Assigned" else "Unassigned"

        return FrontendJobResponse(
            id=job.id,
            title=job.title,
            requiredSkills=job.requiredSkills,
            # Translated visualization fields
            site=job.region,          # temporary alias — see docstring
            startDate=job.scheduledDate,
            endDate=end_date_str,
            effortDays=effort_days,
            displayStatus=display_status,
            # Preserved domain fields
            scheduledDate=job.scheduledDate,
            estimatedDuration=job.estimatedDuration,
            region=job.region,
            status=job.status,
            description=job.description,
            priority=job.priority,
        )

    def _translate_assignment(
        self, assignment: AssignmentResponse
    ) -> FrontendAssignmentResponse:
        """
        Translate a domain AssignmentResponse into a FrontendAssignmentResponse.

        DOMAIN SEMANTICS PRESERVED:
        Assignments are single-day time-window allocations.
        startDate and endDate are BOTH set to assignmentDate.
        The Gantt bar renders as a 1-day-wide bar on the assignment date.

        TRANSLATIONS:
        - startDate: mapped from assignmentDate
        - endDate: mapped from assignmentDate (same day)

        PRESERVED:
        - assignmentDate, startTime, endTime, status
        """
        return FrontendAssignmentResponse(
            id=assignment.id,
            jobId=assignment.jobId,
            technicianId=assignment.technicianId,
            # Visualization fields (single-day: start == end == assignmentDate)
            startDate=assignment.assignmentDate,
            endDate=assignment.assignmentDate,
            # Preserved domain fields
            assignmentDate=assignment.assignmentDate,
            startTime=assignment.startTime,
            endTime=assignment.endTime,
            status=assignment.status,
        )

    # =========================================================================
    # Private utility helpers
    # =========================================================================

    @staticmethod
    def _group_by(items: list, key_fn) -> dict:
        """
        Group a list of items into a dict by a key function.
        Returns Dict[key, List[item]].
        O(n) — builds lookup once, used for O(1) per-technician access.
        """
        result: dict = {}
        for item in items:
            result.setdefault(key_fn(item), []).append(item)
        return result
