"""
Property-based tests for job status update on assignment deletion.

CORRECTNESS PROPERTIES:

P1 — Last assignment deleted:
  For any job with exactly N active assignments (N >= 1):
  After deleting the last active assignment, job status MUST become "Unassigned".

P2 — Remaining assignments exist:
  For any job with N active assignments (N >= 2):
  After deleting one assignment, job status MUST NOT change
  (update_job_status must not be called).

P3 — Cancelled assignments are ignored:
  Cancelled assignments must not count as "remaining" when deciding
  whether to set the job to "Unassigned".

Uses Hypothesis for property-based testing (100 iterations by default).
"""

from unittest.mock import MagicMock

from hypothesis import given, settings, assume
from hypothesis import strategies as st

from modules.assignments.service import AssignmentService
from tests.conftest import make_assignment_response


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _make_service(
    assignment_to_delete,
    remaining_after_delete,
):
    """
    Build a fully mocked AssignmentService for delete_assignment() tests.

    assignment_to_delete: the AssignmentResponse that will be fetched by get_by_id()
    remaining_after_delete: list of AssignmentResponse returned by get_by_job_id()
                            after the deletion (simulates post-delete state)
    """
    mock_repo = MagicMock()
    mock_repo.get_by_id.return_value = assignment_to_delete
    mock_repo.get_by_job_id.return_value = remaining_after_delete

    mock_job_svc = MagicMock()

    service = AssignmentService(
        repository=mock_repo,
        validator=MagicMock(),
        technician_service=MagicMock(),
        job_service=mock_job_svc,
        leave_service=MagicMock(),
    )
    return service, mock_job_svc


# ---------------------------------------------------------------------------
# Strategies
# ---------------------------------------------------------------------------

_ASSIGNMENT_STATUSES = st.sampled_from(["Active", "Completed"])
_N_REMAINING = st.integers(min_value=1, max_value=10)


# ---------------------------------------------------------------------------
# P1: Last assignment → job becomes Unassigned
# ---------------------------------------------------------------------------

@settings(max_examples=100)
@given(job_id=st.text(min_size=1, max_size=20, alphabet="abcdefghijklmnopqrstuvwxyz0123456789-"))
def test_job_becomes_unassigned_when_last_assignment_deleted(job_id):
    """
    PROPERTY P1: Deleting the last active assignment for a job must set
    the job status to "Unassigned".
    """
    assignment = make_assignment_response(id="a1", job_id=job_id, status="Active")
    service, mock_job_svc = _make_service(
        assignment_to_delete=assignment,
        remaining_after_delete=[],  # no remaining
    )

    result = service.delete_assignment("a1")

    assert result is True
    mock_job_svc.update_job_status.assert_called_once_with(job_id, "Unassigned")


@settings(max_examples=100)
@given(n_cancelled=st.integers(min_value=1, max_value=5))
def test_only_cancelled_remaining_still_triggers_unassigned(n_cancelled):
    """
    PROPERTY P3: If all remaining assignments are Cancelled, the job must
    still become "Unassigned" (cancelled assignments don't count as active).
    """
    assignment = make_assignment_response(id="a1", job_id="job-1", status="Active")
    cancelled_remaining = [
        make_assignment_response(id=f"c{i}", job_id="job-1", status="Cancelled")
        for i in range(n_cancelled)
    ]
    service, mock_job_svc = _make_service(
        assignment_to_delete=assignment,
        remaining_after_delete=cancelled_remaining,
    )

    service.delete_assignment("a1")

    mock_job_svc.update_job_status.assert_called_once_with("job-1", "Unassigned")


# ---------------------------------------------------------------------------
# P2: Remaining active assignments → job status unchanged
# ---------------------------------------------------------------------------

@settings(max_examples=100)
@given(n_remaining=_N_REMAINING)
def test_job_status_not_changed_when_active_assignments_remain(n_remaining):
    """
    PROPERTY P2: If at least one active assignment remains after deletion,
    update_job_status must NOT be called.
    """
    assignment = make_assignment_response(id="a1", job_id="job-1", status="Active")
    remaining = [
        make_assignment_response(id=f"r{i}", job_id="job-1", status="Active")
        for i in range(n_remaining)
    ]
    service, mock_job_svc = _make_service(
        assignment_to_delete=assignment,
        remaining_after_delete=remaining,
    )

    service.delete_assignment("a1")

    mock_job_svc.update_job_status.assert_not_called()


# ---------------------------------------------------------------------------
# Deletion of non-existent assignment
# ---------------------------------------------------------------------------

@settings(max_examples=100)
@given(assignment_id=st.text(min_size=1, max_size=36))
def test_delete_nonexistent_returns_false_and_does_not_update_job(assignment_id):
    """
    PROPERTY: Deleting a non-existent assignment must return False and
    must never call update_job_status.
    """
    mock_repo = MagicMock()
    mock_repo.get_by_id.return_value = None  # not found
    mock_job_svc = MagicMock()

    service = AssignmentService(
        repository=mock_repo,
        validator=MagicMock(),
        technician_service=MagicMock(),
        job_service=mock_job_svc,
        leave_service=MagicMock(),
    )

    result = service.delete_assignment(assignment_id)

    assert result is False
    mock_job_svc.update_job_status.assert_not_called()
    mock_repo.delete.assert_not_called()
