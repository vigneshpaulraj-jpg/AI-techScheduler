"""
Assignment Repository - Data access layer for assignment records.

LIFECYCLE:
- Repository expected to be singleton-scoped via dependency injection (@lru_cache)
- Constructor called once at application startup
- In-memory store maintained for application lifetime

STATE PROTECTION:
- All methods return copies using model_copy() to prevent external mutations
- Protects repository state integrity

CONTRACT COMPLIANCE:
- Implements RepositoryInterface[AssignmentResponse]
- NO business logic — pure data access only
- Business rules live in AssignmentService and AssignmentValidator

SEED DATE STRATEGY:
- All assignmentDates are computed relative to today at startup time.
- Assignments reference job-001 through job-012 (seeded in JobRepository).
- Offsets mirror the job offsets so each assignment falls on its job's scheduledDate.
- Non-overlapping time windows are preserved per technician per day.
"""

import datetime
from typing import Dict, List, Optional
from shared.repository import RepositoryInterface
from modules.assignments.schemas import AssignmentResponse


def _d(offset_days: int) -> str:
    """Return an ISO date string offset from today by the given number of days."""
    return (datetime.date.today() + datetime.timedelta(days=offset_days)).isoformat()


class AssignmentRepository(RepositoryInterface[AssignmentResponse]):
    """
    Data access layer for assignment records.

    MANDATORY: Implements RepositoryInterface[AssignmentResponse]

    CONTRACT COMPLIANCE:
    - Implements all 5 standard methods: get_all, get_by_id, create, update, delete
    - Returns copies to prevent state mutations
    - No business logic (pure data access)
    - Custom query methods for domain-specific lookups are acceptable
    """

    def __init__(self):
        """
        Initialize repository with in-memory store.

        LIFECYCLE NOTE:
        This constructor is called once when the repository is first created.
        Since repositories are singleton-scoped (@lru_cache in dependencies.py),
        the seeded data is initialized only once per application lifetime.
        Multiple instantiations would duplicate seeded data — prevented by @lru_cache.
        """
        self._store: Dict[str, AssignmentResponse] = {}
        self._seed_data()

    # -------------------------------------------------------------------------
    # RepositoryInterface implementation
    # -------------------------------------------------------------------------

    def get_all(self) -> List[AssignmentResponse]:
        """
        Retrieve all assignments.

        STATE PROTECTION: Returns copies to prevent external mutations.

        Returns:
            List[AssignmentResponse]: List of all assignment records (copies)
        """
        return [a.model_copy() for a in self._store.values()]

    def get_by_id(self, assignment_id: str) -> Optional[AssignmentResponse]:
        """
        Retrieve an assignment by ID.

        STATE PROTECTION: Returns a copy to prevent external mutations.

        Args:
            assignment_id: UUID string identifier

        Returns:
            Optional[AssignmentResponse]: Assignment if found (copy), None otherwise
        """
        assignment = self._store.get(assignment_id)
        return assignment.model_copy() if assignment else None

    def create(self, assignment: AssignmentResponse) -> AssignmentResponse:
        """
        Create a new assignment.

        STATE PROTECTION: Stores and returns a copy.

        Args:
            assignment: Assignment record to create

        Returns:
            AssignmentResponse: The created assignment (copy)
        """
        self._store[assignment.id] = assignment.model_copy()
        return assignment.model_copy()

    def update(
        self, assignment_id: str, assignment: AssignmentResponse
    ) -> Optional[AssignmentResponse]:
        """
        Update an existing assignment.

        STATE PROTECTION: Stores and returns a copy.

        Args:
            assignment_id: UUID string identifier
            assignment: Updated assignment record

        Returns:
            Optional[AssignmentResponse]: Updated assignment if found (copy), None otherwise
        """
        if assignment_id in self._store:
            self._store[assignment_id] = assignment.model_copy()
            return assignment.model_copy()
        return None

    def delete(self, assignment_id: str) -> bool:
        """
        Delete an assignment.

        Args:
            assignment_id: UUID string identifier

        Returns:
            bool: True if deleted, False if not found
        """
        if assignment_id in self._store:
            del self._store[assignment_id]
            return True
        return False

    # -------------------------------------------------------------------------
    # Custom query methods (domain-specific, not part of RepositoryInterface)
    # -------------------------------------------------------------------------

    def get_by_technician_id(self, technician_id: str) -> List[AssignmentResponse]:
        """
        Get all assignments for a specific technician.

        CUSTOM QUERY: Domain-specific lookup, acceptable alongside standard interface.
        STATE PROTECTION: Returns copies.

        Args:
            technician_id: UUID string of the technician

        Returns:
            List[AssignmentResponse]: Assignments for the technician (copies)
        """
        return [
            a.model_copy()
            for a in self._store.values()
            if a.technicianId == technician_id
        ]

    def get_by_job_id(self, job_id: str) -> List[AssignmentResponse]:
        """
        Get all assignments for a specific job.

        CUSTOM QUERY: Domain-specific lookup, acceptable alongside standard interface.
        STATE PROTECTION: Returns copies.

        Args:
            job_id: UUID string of the job

        Returns:
            List[AssignmentResponse]: Assignments for the job (copies)
        """
        return [
            a.model_copy()
            for a in self._store.values()
            if a.jobId == job_id
        ]

    # -------------------------------------------------------------------------
    # Seed data
    # -------------------------------------------------------------------------

    def _seed_data(self):
        """
        Pre-populate store with 12 realistic assignment records using dynamic dates.

        DATE STRATEGY:
        assignmentDate offsets mirror the job scheduledDate offsets in JobRepository:
          job-001 → _d(0)   (today)
          job-002 → _d(1)   (tomorrow)
          job-003 → _d(2)
          job-004 → _d(3)
          job-005 → _d(4)
          job-006 → _d(7)   (next week)
          job-007 → _d(8)
          job-008 → _d(9)
          job-009 → _d(10)
          job-010 → _d(11)
          job-011 → _d(14)  (next month)
          job-012 → _d(16)

        PRESERVED:
        - All assignment IDs (assign-001 … assign-012)
        - All technician IDs (tech-001 … tech-010)
        - All job ID references
        - All startTime / endTime values (single-day time-window semantics)
        - All status values
        - Non-overlapping time windows per technician per day

        VALIDATION TEST COVERAGE:
        - assign-001 and assign-011 both use tech-001 on different days → no conflict
        - assign-002 and assign-012 both use tech-002 on different days → no conflict
        - Leave records in LeaveRepository overlap some of these dates intentionally
          to keep leave-conflict validation testable
        """
        seed_assignments = [
            # ── Current week ──────────────────────────────────────────────
            AssignmentResponse(
                id="assign-001",
                technicianId="tech-001",
                jobId="job-001",
                assignmentDate=_d(0),         # today — job-001 scheduledDate
                startTime="08:00",
                endTime="12:00",
                status="Active",
            ),
            AssignmentResponse(
                id="assign-002",
                technicianId="tech-002",
                jobId="job-002",
                assignmentDate=_d(1),         # tomorrow — job-002 scheduledDate
                startTime="09:00",
                endTime="17:00",
                status="Active",
            ),
            AssignmentResponse(
                id="assign-003",
                technicianId="tech-003",
                jobId="job-003",
                assignmentDate=_d(2),
                startTime="08:00",
                endTime="16:00",
                status="Active",
            ),
            AssignmentResponse(
                id="assign-004",
                technicianId="tech-004",
                jobId="job-004",
                assignmentDate=_d(3),
                startTime="10:00",
                endTime="14:00",
                status="Active",
            ),
            AssignmentResponse(
                id="assign-005",
                technicianId="tech-005",
                jobId="job-005",
                assignmentDate=_d(4),
                startTime="08:00",
                endTime="17:00",
                status="Active",
            ),
            # ── Next week ─────────────────────────────────────────────────
            AssignmentResponse(
                id="assign-006",
                technicianId="tech-006",
                jobId="job-006",
                assignmentDate=_d(7),
                startTime="09:00",
                endTime="13:00",
                status="Active",
            ),
            AssignmentResponse(
                id="assign-007",
                technicianId="tech-007",
                jobId="job-007",
                assignmentDate=_d(8),
                startTime="08:00",
                endTime="12:00",
                status="Active",
            ),
            AssignmentResponse(
                id="assign-008",
                technicianId="tech-008",
                jobId="job-008",
                assignmentDate=_d(9),
                startTime="13:00",
                endTime="17:00",
                status="Active",
            ),
            AssignmentResponse(
                id="assign-009",
                technicianId="tech-009",
                jobId="job-009",
                assignmentDate=_d(10),
                startTime="08:00",
                endTime="16:00",
                status="Active",
            ),
            AssignmentResponse(
                id="assign-010",
                technicianId="tech-010",
                jobId="job-010",
                assignmentDate=_d(11),
                startTime="09:00",
                endTime="17:00",
                status="Active",
            ),
            # ── Next month ────────────────────────────────────────────────
            AssignmentResponse(
                id="assign-011",
                technicianId="tech-001",
                jobId="job-011",
                assignmentDate=_d(14),        # tech-001 on a different day → no overlap
                startTime="08:00",
                endTime="12:00",
                status="Active",
            ),
            AssignmentResponse(
                id="assign-012",
                technicianId="tech-002",
                jobId="job-012",
                assignmentDate=_d(16),        # tech-002 on a different day → no overlap
                startTime="13:00",
                endTime="17:00",
                status="Active",
            ),
        ]

        for assignment in seed_assignments:
            self._store[assignment.id] = assignment
