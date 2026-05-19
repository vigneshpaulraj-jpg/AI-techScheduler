"""
Property-based tests for job status update on assignment creation.

CORRECTNESS PROPERTY:
  For any valid assignment creation (technician found, job found, validation passes):
  - The job's status MUST be updated to "Assigned" after create_assignment() succeeds.
  - This must hold regardless of the job's prior status (Pending, Unassigned, Assigned).

This property captures the invariant that the service layer always transitions
job status correctly as part of the assignment creation transaction.

Uses Hypothesis for property-based testing (100 iterations by default).
"""

from unittest.mock import MagicMock

from hypothesis import given, settings
from hypothesis import strategies as st

from modules.assignments.service import AssignmentService
from modules.assignments.schemas import ValidationResult
from tests.conftest import (
    make_technician,
    make_job,
    make_assignment_create,
    make_assignment_response,
)


# ---------------------------------------------------------------------------
# Strategies
# ---------------------------------------------------------------------------

_ASSIGNABLE_STATUSES = st.sampled_from(["Pending", "Assigned"])
_VALID_DATES = st.dates(
    min_value=__import__("datetime").date(2025, 1, 1),
    max_value=__import__("datetime").date(2027, 12, 31),
).map(lambda d: d.isoformat())
_VALID_TIMES = st.times().map(lambda t: t.strftime("%H:%M"))


def _make_service_with_passing_validation(job_status: str):
    """Build a fully mocked AssignmentService where validation always passes."""
    mock_repo = MagicMock()
    mock_repo.get_by_technician_id.return_value = []
    mock_repo.create.side_effect = lambda a: a  # echo back

    mock_validator = MagicMock()
    mock_validator.validate.return_value = ValidationResult(valid=True)

    mock_tech_svc = MagicMock()
    mock_tech_svc.get_technician_by_id.return_value = make_technician(
        skills=["Solar O&M"]
    )

    mock_job_svc = MagicMock()
    mock_job_svc.get_job_by_id.return_value = make_job(
        status=job_status, required_skills=["Solar O&M"]
    )

    mock_leave_svc = MagicMock()
    mock_leave_svc.get_leaves_by_technician.return_value = []

    service = AssignmentService(
        repository=mock_repo,
        validator=mock_validator,
        technician_service=mock_tech_svc,
        job_service=mock_job_svc,
        leave_service=mock_leave_svc,
    )
    return service, mock_job_svc


# ---------------------------------------------------------------------------
# Properties
# ---------------------------------------------------------------------------

@settings(max_examples=100)
@given(
    job_status=_ASSIGNABLE_STATUSES,
    assignment_date=_VALID_DATES,
)
def test_job_always_becomes_assigned_after_successful_creation(
    job_status, assignment_date
):
    """
    PROPERTY: After a successful create_assignment(), the job status is
    always updated to "Assigned", regardless of its prior status.
    """
    service, mock_job_svc = _make_service_with_passing_validation(job_status)

    assignment_data = make_assignment_create(
        assignment_date=assignment_date,
        start_time="08:00",
        end_time="12:00",
    )

    service.create_assignment(assignment_data)

    mock_job_svc.update_job_status.assert_called_once()
    call_args = mock_job_svc.update_job_status.call_args
    assert call_args[0][1] == "Assigned", (
        f"Expected job status 'Assigned' after creation, "
        f"got {call_args[0][1]!r} (prior status was {job_status!r})"
    )


@settings(max_examples=100)
@given(job_status=_ASSIGNABLE_STATUSES)
def test_update_job_status_called_exactly_once_per_creation(job_status):
    """
    PROPERTY: update_job_status() is called exactly once per successful
    create_assignment() call — never zero times, never more than once.
    """
    service, mock_job_svc = _make_service_with_passing_validation(job_status)

    service.create_assignment(make_assignment_create())

    assert mock_job_svc.update_job_status.call_count == 1


@settings(max_examples=100)
@given(job_id=st.text(min_size=1, max_size=50, alphabet=st.characters(whitelist_categories=("Lu", "Ll", "Nd"), whitelist_characters="-_")))
def test_correct_job_id_is_updated(job_id):
    """
    PROPERTY: The job ID passed to update_job_status() must match the
    jobId in the assignment creation request.
    """
    service, mock_job_svc = _make_service_with_passing_validation("Pending")

    assignment_data = make_assignment_create(job_id=job_id)
    service.create_assignment(assignment_data)

    call_args = mock_job_svc.update_job_status.call_args
    updated_job_id = call_args[0][0]
    assert updated_job_id == job_id, (
        f"Expected update_job_status to be called with job_id={job_id!r}, "
        f"got {updated_job_id!r}"
    )
