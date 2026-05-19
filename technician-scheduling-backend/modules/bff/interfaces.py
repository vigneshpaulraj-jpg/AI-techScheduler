"""
BFF Service Interface - Abstract contract for BFF aggregation operations.

TWO GROUPS OF METHODS:

GROUP 1 — Domain aggregation (original)
    Return raw domain DTOs. Used by /bff/* endpoints.

GROUP 2 — Frontend translation (new)
    Return frontend-shaped DTOs. Used by /bff/frontend/* endpoints.
    Translate domain shapes without modifying domain models.
"""

from abc import ABC, abstractmethod
from typing import List

from modules.bff.schemas import (
    # Group 1 — domain aggregation
    DashboardResponse,
    TechnicianAssignmentSummary,
    JobOverviewResponse,
    AvailabilitySummaryResponse,
    # Group 2 — frontend translation
    FrontendDashboardResponse,
    FrontendAvailabilitySummaryResponse,
    FrontendJobResponse,
    FrontendAssignmentResponse,
)


class BFFServiceInterface(ABC):
    """
    Abstract interface for BFF aggregation and translation service.

    All methods are read-only.
    No mutations, no business logic, no validation.
    """

    # =========================================================================
    # GROUP 1 — Domain aggregation (original endpoints)
    # =========================================================================

    @abstractmethod
    def get_dashboard(self) -> DashboardResponse:
        """
        Aggregate full dashboard data using raw domain DTOs.
        Used by GET /bff/dashboard.
        """
        pass

    @abstractmethod
    def get_technician_summary(self, technician_id: str) -> TechnicianAssignmentSummary:
        """
        Aggregate per-technician schedule summary using raw domain DTOs.
        Used by GET /bff/technicians/{id}/summary.
        """
        pass

    @abstractmethod
    def get_jobs_overview(self) -> list:
        """
        Aggregate all jobs with assignment details using raw domain DTOs.
        Used by GET /bff/jobs/overview.
        """
        pass

    @abstractmethod
    def get_availability_summary(self, query_date: str) -> AvailabilitySummaryResponse:
        """
        Aggregate technician availability using raw domain DTOs.
        Used by GET /bff/availability.
        """
        pass

    # =========================================================================
    # GROUP 2 — Frontend translation (new /bff/frontend/* endpoints)
    # =========================================================================

    @abstractmethod
    def get_frontend_dashboard(self) -> FrontendDashboardResponse:
        """
        Aggregate and translate full dashboard data into frontend-shaped DTOs.
        Used by GET /bff/frontend/dashboard.

        Returns:
            FrontendDashboardResponse: Frontend-ready payload with translated
            technicians, jobs, assignments, leaves, skills, and stats.
        """
        pass

    @abstractmethod
    def get_frontend_jobs(self) -> List[FrontendJobResponse]:
        """
        Return all jobs translated into frontend-shaped DTOs.
        Used by GET /bff/frontend/jobs.

        Returns:
            List[FrontendJobResponse]: Jobs with startDate, endDate, effortDays,
            site alias, and displayStatus.
        """
        pass

    @abstractmethod
    def get_frontend_assignments(self) -> List[FrontendAssignmentResponse]:
        """
        Return all assignments translated into frontend-shaped DTOs.
        Used by GET /bff/frontend/assignments.

        Returns:
            List[FrontendAssignmentResponse]: Assignments with startDate/endDate
            mapped from assignmentDate, plus preserved domain fields.
        """
        pass

    @abstractmethod
    def get_frontend_availability(
        self, query_date: str
    ) -> FrontendAvailabilitySummaryResponse:
        """
        Return technician availability with frontend-shaped technician DTOs.
        Used by GET /bff/frontend/availability.

        Args:
            query_date: Date string in ISO 8601 format (YYYY-MM-DD)

        Returns:
            FrontendAvailabilitySummaryResponse: Availability with
            FrontendTechnicianResponse entries (includes avatarInitials etc.)
        """
        pass
