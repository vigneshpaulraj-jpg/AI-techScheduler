"""
Assignment Validator - Pure, stateless validation component.

STRICT RULES (CRITICAL):
- This class is PURE and STATELESS
- MUST NOT access any repository
- MUST NOT access any service
- MUST NOT raise HTTPException or any exception
- MUST ONLY return ValidationResult objects
- All required data is passed as input parameters

DESIGN RATIONALE:
- Separation of validation logic from orchestration
- Enables independent unit testing of business rules
- Supports future extraction to a dedicated validation service
- DRY PRINCIPLE: Uses shared check_date_overlap() utility
"""

from typing import List
from modules.assignments.schemas import AssignmentCreate, AssignmentResponse, ValidationResult
from modules.technicians.schemas import TechnicianResponse
from modules.jobs.schemas import JobResponse
from modules.leaves.schemas import LeaveResponse
from shared.utils import check_date_overlap


class AssignmentValidator:
    """
    Pure, stateless validator for assignment business rules.

    STATELESS: No instance variables, no mutable state.
    PURE: All inputs passed as parameters, no side effects.
    NO EXCEPTIONS: Returns ValidationResult, never raises.

    This class can be safely shared as a singleton since it has no state.
    """

    def validate(
        self,
        technician: TechnicianResponse,
        job: JobResponse,
        assignment_data: AssignmentCreate,
        existing_assignments: List[AssignmentResponse],
        leaves: List[LeaveResponse],
    ) -> ValidationResult:
        """
        Run all validation rules against the proposed assignment.

        VALIDATION ORDER (fail-fast):
        1. Job is assignable (status check)
        2. Technician has required skills
        3. No leave conflict on assignment date
        4. No time overlap with existing assignments on same date

        Args:
            technician: Technician entity (pre-fetched by service)
            job: Job entity (pre-fetched by service)
            assignment_data: Proposed assignment data
            existing_assignments: All existing assignments for this technician
            leaves: All leave records for this technician

        Returns:
            ValidationResult: valid=True if all rules pass, otherwise
                              valid=False with reason and error_code set
        """
        # Rule 1: Job must be in an assignable state
        result = self._check_job_assignable(job)
        if not result.valid:
            return result

        # Rule 2: Technician must have at least one required skill
        result = self._check_skill_match(technician, job)
        if not result.valid:
            return result

        # Rule 3: Technician must not be on leave on the assignment date
        result = self._check_leave_conflict(assignment_data, leaves)
        if not result.valid:
            return result

        # Rule 4: Technician must not have a time overlap on the same date
        result = self._check_time_overlap(assignment_data, existing_assignments)
        if not result.valid:
            return result

        return ValidationResult(valid=True)

    # -------------------------------------------------------------------------
    # Private rule methods — each returns a ValidationResult, never raises
    # -------------------------------------------------------------------------

    def _check_job_assignable(self, job: JobResponse) -> ValidationResult:
        """
        Rule: Job must not already be in a terminal or non-assignable state.

        Assignable statuses: Pending, Unassigned
        Non-assignable statuses: Completed, Cancelled, In Progress

        Args:
            job: Job entity

        Returns:
            ValidationResult
        """
        non_assignable = {"Completed", "Cancelled", "In Progress"}
        if job.status in non_assignable:
            return ValidationResult(
                valid=False,
                reason=(
                    f"Job '{job.id}' cannot be assigned because its status is "
                    f"'{job.status}'. Only jobs with status Pending or Unassigned "
                    f"can be assigned."
                ),
                error_code="INVALID_JOB_STATE",
            )
        return ValidationResult(valid=True)

    def _check_skill_match(
        self, technician: TechnicianResponse, job: JobResponse
    ) -> ValidationResult:
        """
        Rule: Technician must have at least one skill from the job's requiredSkills.

        Uses set intersection for O(n) performance.

        Args:
            technician: Technician entity
            job: Job entity

        Returns:
            ValidationResult
        """
        technician_skills = set(technician.skills)
        required_skills = set(job.requiredSkills)
        matching = technician_skills & required_skills

        if not matching:
            return ValidationResult(
                valid=False,
                reason=(
                    f"Technician '{technician.id}' does not have any of the required "
                    f"skills {sorted(required_skills)}. "
                    f"Technician skills: {sorted(technician_skills)}."
                ),
                error_code="SKILL_MISMATCH",
            )
        return ValidationResult(valid=True)

    def _check_leave_conflict(
        self,
        assignment_data: AssignmentCreate,
        leaves: List[LeaveResponse],
    ) -> ValidationResult:
        """
        Rule: Technician must not be on leave on the assignment date.

        DRY PRINCIPLE: Uses shared check_date_overlap() from shared/utils.py.
        Treats the assignment date as a single-day range for overlap detection.

        Args:
            assignment_data: Proposed assignment data
            leaves: All leave records for this technician

        Returns:
            ValidationResult
        """
        for leave in leaves:
            if check_date_overlap(
                assignment_data.assignmentDate,
                assignment_data.assignmentDate,  # single-day range
                leave.startDate,
                leave.endDate,
            ):
                return ValidationResult(
                    valid=False,
                    reason=(
                        f"Technician is on leave ({leave.type}) from "
                        f"{leave.startDate} to {leave.endDate}, which conflicts "
                        f"with the assignment date {assignment_data.assignmentDate}."
                    ),
                    error_code="LEAVE_CONFLICT",
                )
        return ValidationResult(valid=True)

    def _check_time_overlap(
        self,
        assignment_data: AssignmentCreate,
        existing_assignments: List[AssignmentResponse],
    ) -> ValidationResult:
        """
        Rule: Technician must not have a time overlap on the same assignment date.

        Checks only assignments on the same date, then compares time windows.
        Overlap condition: startA < endB AND endA > startB (exclusive boundaries).

        Args:
            assignment_data: Proposed assignment data
            existing_assignments: All existing assignments for this technician

        Returns:
            ValidationResult
        """
        for existing in existing_assignments:
            # Only check assignments on the same date
            if existing.assignmentDate != assignment_data.assignmentDate:
                continue

            # Skip cancelled assignments — they no longer block the slot
            if existing.status == "Cancelled":
                continue

            # Compare time windows using string comparison (HH:MM sorts correctly)
            new_start = assignment_data.startTime
            new_end = assignment_data.endTime
            ex_start = existing.startTime
            ex_end = existing.endTime

            # Overlap: new starts before existing ends AND new ends after existing starts
            if new_start < ex_end and new_end > ex_start:
                return ValidationResult(
                    valid=False,
                    reason=(
                        f"Technician already has an assignment on "
                        f"{assignment_data.assignmentDate} from {ex_start} to {ex_end} "
                        f"(assignment '{existing.id}'). "
                        f"Proposed time {new_start}–{new_end} overlaps."
                    ),
                    error_code="OVERLAP_CONFLICT",
                )
        return ValidationResult(valid=True)
