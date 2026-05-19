"""
Unit tests for AssignmentValidator.

Tests each validation rule in isolation.
The validator is pure and stateless — no mocks needed, just domain objects.

Rules tested:
1. _check_job_assignable   — job status gate
2. _check_skill_match      — technician skill intersection
3. _check_leave_conflict   — leave date overlap
4. _check_time_overlap     — intra-day time window overlap
"""

import pytest

from modules.assignments.validator import AssignmentValidator
from tests.conftest import (
    make_technician,
    make_job,
    make_assignment_create,
    make_assignment_response,
    make_leave,
)


@pytest.fixture
def validator():
    return AssignmentValidator()


# ---------------------------------------------------------------------------
# Helper: run full validate() with sensible defaults
# ---------------------------------------------------------------------------

def run_validate(
    validator,
    *,
    technician=None,
    job=None,
    assignment_data=None,
    existing_assignments=None,
    leaves=None,
):
    return validator.validate(
        technician=technician or make_technician(skills=["Solar O&M"]),
        job=job or make_job(required_skills=["Solar O&M"], status="Pending"),
        assignment_data=assignment_data or make_assignment_create(),
        existing_assignments=existing_assignments if existing_assignments is not None else [],
        leaves=leaves if leaves is not None else [],
    )


# ---------------------------------------------------------------------------
# Job assignability
# ---------------------------------------------------------------------------

class TestJobAssignable:
    def test_pending_job_is_assignable(self, validator):
        result = run_validate(validator, job=make_job(status="Pending"))
        assert result.valid is True

    def test_assigned_status_is_also_assignable(self, validator):
        # A job already "Assigned" can receive additional technicians
        result = run_validate(validator, job=make_job(status="Assigned"))
        assert result.valid is True

    def test_assigned_job_is_assignable(self, validator):
        # Already assigned jobs can receive additional technicians
        result = run_validate(validator, job=make_job(status="Assigned"))
        assert result.valid is True

    @pytest.mark.parametrize("bad_status", ["Completed", "Cancelled", "In Progress"])
    def test_terminal_job_status_is_not_assignable(self, validator, bad_status):
        result = run_validate(validator, job=make_job(status=bad_status))
        assert result.valid is False
        assert result.error_code == "INVALID_JOB_STATE"
        assert bad_status in result.reason


# ---------------------------------------------------------------------------
# Skill matching
# ---------------------------------------------------------------------------

class TestSkillMatch:
    def test_exact_skill_match_passes(self, validator):
        tech = make_technician(skills=["Solar O&M"])
        job = make_job(required_skills=["Solar O&M"])
        result = run_validate(validator, technician=tech, job=job)
        assert result.valid is True

    def test_partial_skill_overlap_passes(self, validator):
        """At least one matching skill is sufficient."""
        tech = make_technician(skills=["Solar O&M", "SCADA", "Electrical L2"])
        job = make_job(required_skills=["Solar O&M", "Inverter Maintenance"])
        result = run_validate(validator, technician=tech, job=job)
        assert result.valid is True

    def test_no_matching_skills_fails(self, validator):
        tech = make_technician(skills=["SCADA"])
        job = make_job(required_skills=["Solar O&M", "Inverter Maintenance"])
        result = run_validate(validator, technician=tech, job=job)
        assert result.valid is False
        assert result.error_code == "SKILL_MISMATCH"

    def test_empty_technician_skills_fails(self, validator):
        tech = make_technician(skills=[])
        job = make_job(required_skills=["Solar O&M"])
        result = run_validate(validator, technician=tech, job=job)
        assert result.valid is False
        assert result.error_code == "SKILL_MISMATCH"

    def test_skill_match_is_case_sensitive(self, validator):
        """Skills are matched exactly — 'solar o&m' != 'Solar O&M'."""
        tech = make_technician(skills=["solar o&m"])
        job = make_job(required_skills=["Solar O&M"])
        result = run_validate(validator, technician=tech, job=job)
        assert result.valid is False
        assert result.error_code == "SKILL_MISMATCH"


# ---------------------------------------------------------------------------
# Leave conflict
# ---------------------------------------------------------------------------

class TestLeaveConflict:
    def test_no_leave_passes(self, validator):
        result = run_validate(
            validator,
            assignment_data=make_assignment_create(assignment_date="2026-06-01"),
            leaves=[],
        )
        assert result.valid is True

    def test_leave_on_exact_assignment_date_fails(self, validator):
        leave = make_leave(start_date="2026-06-01", end_date="2026-06-01")
        result = run_validate(
            validator,
            assignment_data=make_assignment_create(assignment_date="2026-06-01"),
            leaves=[leave],
        )
        assert result.valid is False
        assert result.error_code == "LEAVE_CONFLICT"

    def test_leave_spanning_assignment_date_fails(self, validator):
        leave = make_leave(start_date="2026-05-28", end_date="2026-06-05")
        result = run_validate(
            validator,
            assignment_data=make_assignment_create(assignment_date="2026-06-01"),
            leaves=[leave],
        )
        assert result.valid is False
        assert result.error_code == "LEAVE_CONFLICT"

    def test_leave_before_assignment_date_passes(self, validator):
        leave = make_leave(start_date="2026-05-20", end_date="2026-05-31")
        result = run_validate(
            validator,
            assignment_data=make_assignment_create(assignment_date="2026-06-01"),
            leaves=[leave],
        )
        assert result.valid is True

    def test_leave_after_assignment_date_passes(self, validator):
        leave = make_leave(start_date="2026-06-02", end_date="2026-06-10")
        result = run_validate(
            validator,
            assignment_data=make_assignment_create(assignment_date="2026-06-01"),
            leaves=[leave],
        )
        assert result.valid is True

    def test_leave_adjacent_day_before_passes(self, validator):
        """Leave ending the day before the assignment must not conflict."""
        leave = make_leave(start_date="2026-05-29", end_date="2026-05-31")
        result = run_validate(
            validator,
            assignment_data=make_assignment_create(assignment_date="2026-06-01"),
            leaves=[leave],
        )
        assert result.valid is True


# ---------------------------------------------------------------------------
# Time overlap
# ---------------------------------------------------------------------------

class TestTimeOverlap:
    def test_no_existing_assignments_passes(self, validator):
        result = run_validate(validator, existing_assignments=[])
        assert result.valid is True

    def test_non_overlapping_time_on_same_date_passes(self, validator):
        existing = make_assignment_response(
            assignment_date="2026-06-01",
            start_time="08:00",
            end_time="12:00",
        )
        new_assignment = make_assignment_create(
            assignment_date="2026-06-01",
            start_time="13:00",
            end_time="17:00",
        )
        result = run_validate(
            validator,
            assignment_data=new_assignment,
            existing_assignments=[existing],
        )
        assert result.valid is True

    def test_overlapping_time_on_same_date_fails(self, validator):
        existing = make_assignment_response(
            assignment_date="2026-06-01",
            start_time="08:00",
            end_time="14:00",
        )
        new_assignment = make_assignment_create(
            assignment_date="2026-06-01",
            start_time="12:00",
            end_time="16:00",
        )
        result = run_validate(
            validator,
            assignment_data=new_assignment,
            existing_assignments=[existing],
        )
        assert result.valid is False
        assert result.error_code == "OVERLAP_CONFLICT"

    def test_exact_same_time_window_fails(self, validator):
        existing = make_assignment_response(
            assignment_date="2026-06-01",
            start_time="08:00",
            end_time="12:00",
        )
        new_assignment = make_assignment_create(
            assignment_date="2026-06-01",
            start_time="08:00",
            end_time="12:00",
        )
        result = run_validate(
            validator,
            assignment_data=new_assignment,
            existing_assignments=[existing],
        )
        assert result.valid is False
        assert result.error_code == "OVERLAP_CONFLICT"

    def test_adjacent_time_windows_pass(self, validator):
        """End of existing == start of new is NOT an overlap (exclusive boundary)."""
        existing = make_assignment_response(
            assignment_date="2026-06-01",
            start_time="08:00",
            end_time="12:00",
        )
        new_assignment = make_assignment_create(
            assignment_date="2026-06-01",
            start_time="12:00",
            end_time="16:00",
        )
        result = run_validate(
            validator,
            assignment_data=new_assignment,
            existing_assignments=[existing],
        )
        assert result.valid is True

    def test_overlap_on_different_date_passes(self, validator):
        """Same time window on a different date must not conflict."""
        existing = make_assignment_response(
            assignment_date="2026-06-02",
            start_time="08:00",
            end_time="17:00",
        )
        new_assignment = make_assignment_create(
            assignment_date="2026-06-01",
            start_time="08:00",
            end_time="17:00",
        )
        result = run_validate(
            validator,
            assignment_data=new_assignment,
            existing_assignments=[existing],
        )
        assert result.valid is True

    def test_cancelled_assignment_does_not_block_slot(self, validator):
        """Cancelled assignments must be ignored during overlap checks."""
        existing = make_assignment_response(
            assignment_date="2026-06-01",
            start_time="08:00",
            end_time="17:00",
            status="Cancelled",
        )
        new_assignment = make_assignment_create(
            assignment_date="2026-06-01",
            start_time="08:00",
            end_time="17:00",
        )
        result = run_validate(
            validator,
            assignment_data=new_assignment,
            existing_assignments=[existing],
        )
        assert result.valid is True

    def test_new_assignment_contained_within_existing_fails(self, validator):
        """New window fully inside existing window must fail."""
        existing = make_assignment_response(
            assignment_date="2026-06-01",
            start_time="08:00",
            end_time="17:00",
        )
        new_assignment = make_assignment_create(
            assignment_date="2026-06-01",
            start_time="10:00",
            end_time="14:00",
        )
        result = run_validate(
            validator,
            assignment_data=new_assignment,
            existing_assignments=[existing],
        )
        assert result.valid is False
        assert result.error_code == "OVERLAP_CONFLICT"


# ---------------------------------------------------------------------------
# Validation priority (fail-fast ordering)
# ---------------------------------------------------------------------------

class TestValidationPriority:
    def test_job_state_checked_before_skills(self, validator):
        """INVALID_JOB_STATE must be returned before SKILL_MISMATCH."""
        tech = make_technician(skills=[])  # would fail skill check
        job = make_job(required_skills=["Solar O&M"], status="Completed")  # fails state check
        result = run_validate(validator, technician=tech, job=job)
        assert result.error_code == "INVALID_JOB_STATE"

    def test_skill_mismatch_checked_before_leave_conflict(self, validator):
        """SKILL_MISMATCH must be returned before LEAVE_CONFLICT."""
        tech = make_technician(skills=["SCADA"])  # no matching skill
        job = make_job(required_skills=["Solar O&M"], status="Pending")
        leave = make_leave(start_date="2026-06-01", end_date="2026-06-01")
        result = run_validate(
            validator,
            technician=tech,
            job=job,
            assignment_data=make_assignment_create(assignment_date="2026-06-01"),
            leaves=[leave],
        )
        assert result.error_code == "SKILL_MISMATCH"

    def test_valid_assignment_returns_valid_true(self, validator):
        """All rules pass → valid=True, no error_code."""
        result = run_validate(validator)
        assert result.valid is True
        assert result.error_code is None
        assert result.reason is None
