"""
Unit tests for AssignmentService.

Tests the orchestration layer in isolation.
All dependencies (repository, validator, cross-module services) are mocked.

Covers:
- create_assignment() happy path and all error paths
- delete_assignment() job status update logic
"""

from unittest.mock import MagicMock, patch
import pytest
from fastapi import HTTPException

from modules.assignments.service import AssignmentService
from modules.assignments.schemas import ValidationResult
from tests.conftest import (
    make_technician,
    make_job,
    make_assignment_create,
    make_assignment_response,
    make_leave,
)


# ---------------------------------------------------------------------------
# Fixtures
# ---------------------------------------------------------------------------

@pytest.fixture
def mock_repo():
    repo = MagicMock()
    repo.get_by_technician_id.return_value = []
    repo.get_by_job_id.return_value = []
    return repo


@pytest.fixture
def mock_validator():
    validator = MagicMock()
    # Default: validation passes
    validator.validate.return_value = ValidationResult(valid=True)
    return validator


@pytest.fixture
def mock_technician_service():
    svc = MagicMock()
    svc.get_technician_by_id.return_value = make_technician(skills=["Solar O&M"])
    return svc


@pytest.fixture
def mock_job_service():
    svc = MagicMock()
    svc.get_job_by_id.return_value = make_job(status="Pending")
    return svc


@pytest.fixture
def mock_leave_service():
    svc = MagicMock()
    svc.get_leaves_by_technician.return_value = []
    return svc


@pytest.fixture
def service(
    mock_repo,
    mock_validator,
    mock_technician_service,
    mock_job_service,
    mock_leave_service,
):
    return AssignmentService(
        repository=mock_repo,
        validator=mock_validator,
        technician_service=mock_technician_service,
        job_service=mock_job_service,
        leave_service=mock_leave_service,
    )


# ---------------------------------------------------------------------------
# create_assignment() — happy path
# ---------------------------------------------------------------------------

class TestCreateAssignmentSuccess:
    def test_creates_assignment_and_returns_it(self, service, mock_repo):
        assignment_data = make_assignment_create()
        created = make_assignment_response()
        mock_repo.create.return_value = created

        result = service.create_assignment(assignment_data)

        mock_repo.create.assert_called_once()
        assert result == created

    def test_updates_job_status_to_assigned_after_creation(
        self, service, mock_job_service, mock_repo
    ):
        assignment_data = make_assignment_create(job_id="job-001")
        mock_repo.create.return_value = make_assignment_response()

        service.create_assignment(assignment_data)

        mock_job_service.update_job_status.assert_called_once_with("job-001", "Assigned")

    def test_new_assignment_gets_active_status(self, service, mock_repo):
        assignment_data = make_assignment_create()
        mock_repo.create.side_effect = lambda a: a  # echo back

        result = service.create_assignment(assignment_data)

        assert result.status == "Active"

    def test_new_assignment_gets_uuid(self, service, mock_repo):
        assignment_data = make_assignment_create()
        mock_repo.create.side_effect = lambda a: a

        result = service.create_assignment(assignment_data)

        assert result.id is not None
        assert len(result.id) == 36  # UUID4

    def test_delegates_validation_to_validator(
        self, service, mock_validator, mock_repo
    ):
        assignment_data = make_assignment_create()
        mock_repo.create.return_value = make_assignment_response()

        service.create_assignment(assignment_data)

        mock_validator.validate.assert_called_once()


# ---------------------------------------------------------------------------
# create_assignment() — technician not found (404)
# ---------------------------------------------------------------------------

class TestCreateAssignmentTechnicianNotFound:
    def test_raises_404_when_technician_not_found(
        self, service, mock_technician_service
    ):
        mock_technician_service.get_technician_by_id.return_value = None

        with pytest.raises(HTTPException) as exc_info:
            service.create_assignment(make_assignment_create(technician_id="bad-id"))

        assert exc_info.value.status_code == 404

    def test_does_not_call_validator_when_technician_missing(
        self, service, mock_technician_service, mock_validator
    ):
        mock_technician_service.get_technician_by_id.return_value = None

        with pytest.raises(HTTPException):
            service.create_assignment(make_assignment_create())

        mock_validator.validate.assert_not_called()


# ---------------------------------------------------------------------------
# create_assignment() — job not found (404)
# ---------------------------------------------------------------------------

class TestCreateAssignmentJobNotFound:
    def test_raises_404_when_job_not_found(self, service, mock_job_service):
        mock_job_service.get_job_by_id.return_value = None

        with pytest.raises(HTTPException) as exc_info:
            service.create_assignment(make_assignment_create(job_id="bad-job"))

        assert exc_info.value.status_code == 404

    def test_does_not_call_validator_when_job_missing(
        self, service, mock_job_service, mock_validator
    ):
        mock_job_service.get_job_by_id.return_value = None

        with pytest.raises(HTTPException):
            service.create_assignment(make_assignment_create())

        mock_validator.validate.assert_not_called()


# ---------------------------------------------------------------------------
# create_assignment() — skill mismatch (400)
# ---------------------------------------------------------------------------

class TestCreateAssignmentSkillMismatch:
    def test_raises_400_on_skill_mismatch(self, service, mock_validator):
        mock_validator.validate.return_value = ValidationResult(
            valid=False,
            reason="Technician lacks required skills.",
            error_code="SKILL_MISMATCH",
        )

        with pytest.raises(HTTPException) as exc_info:
            service.create_assignment(make_assignment_create())

        assert exc_info.value.status_code == 400

    def test_error_detail_contains_reason(self, service, mock_validator):
        mock_validator.validate.return_value = ValidationResult(
            valid=False,
            reason="Missing: Solar O&M",
            error_code="SKILL_MISMATCH",
        )

        with pytest.raises(HTTPException) as exc_info:
            service.create_assignment(make_assignment_create())

        assert "Missing: Solar O&M" in exc_info.value.detail

    def test_does_not_create_assignment_on_skill_mismatch(
        self, service, mock_validator, mock_repo
    ):
        mock_validator.validate.return_value = ValidationResult(
            valid=False,
            reason="Skill mismatch",
            error_code="SKILL_MISMATCH",
        )

        with pytest.raises(HTTPException):
            service.create_assignment(make_assignment_create())

        mock_repo.create.assert_not_called()


# ---------------------------------------------------------------------------
# create_assignment() — overlap conflict (409)
# ---------------------------------------------------------------------------

class TestCreateAssignmentOverlapConflict:
    def test_raises_409_on_overlap_conflict(self, service, mock_validator):
        mock_validator.validate.return_value = ValidationResult(
            valid=False,
            reason="Time window overlaps existing assignment.",
            error_code="OVERLAP_CONFLICT",
        )

        with pytest.raises(HTTPException) as exc_info:
            service.create_assignment(make_assignment_create())

        assert exc_info.value.status_code == 409

    def test_raises_409_on_leave_conflict(self, service, mock_validator):
        mock_validator.validate.return_value = ValidationResult(
            valid=False,
            reason="Technician is on leave.",
            error_code="LEAVE_CONFLICT",
        )

        with pytest.raises(HTTPException) as exc_info:
            service.create_assignment(make_assignment_create())

        assert exc_info.value.status_code == 409

    def test_does_not_update_job_status_on_conflict(
        self, service, mock_validator, mock_job_service
    ):
        mock_validator.validate.return_value = ValidationResult(
            valid=False,
            reason="Overlap",
            error_code="OVERLAP_CONFLICT",
        )

        with pytest.raises(HTTPException):
            service.create_assignment(make_assignment_create())

        mock_job_service.update_job_status.assert_not_called()


# ---------------------------------------------------------------------------
# delete_assignment() — job status update logic
# ---------------------------------------------------------------------------

class TestDeleteAssignment:
    def test_returns_false_when_assignment_not_found(self, service, mock_repo):
        mock_repo.get_by_id.return_value = None

        result = service.delete_assignment("nonexistent")

        assert result is False

    def test_returns_true_when_deleted(self, service, mock_repo):
        existing = make_assignment_response(id="a1", job_id="job-1")
        mock_repo.get_by_id.return_value = existing
        mock_repo.get_by_job_id.return_value = []  # no remaining assignments

        result = service.delete_assignment("a1")

        assert result is True
        mock_repo.delete.assert_called_once_with("a1")

    def test_sets_job_to_unassigned_when_no_remaining_assignments(
        self, service, mock_repo, mock_job_service
    ):
        """When the last assignment for a job is deleted, job → 'Unassigned'."""
        existing = make_assignment_response(id="a1", job_id="job-1")
        mock_repo.get_by_id.return_value = existing
        mock_repo.get_by_job_id.return_value = []  # no remaining

        service.delete_assignment("a1")

        mock_job_service.update_job_status.assert_called_once_with("job-1", "Unassigned")

    def test_keeps_job_assigned_when_other_assignments_remain(
        self, service, mock_repo, mock_job_service
    ):
        """When other active assignments remain, job status must NOT change."""
        existing = make_assignment_response(id="a1", job_id="job-1")
        other = make_assignment_response(id="a2", job_id="job-1", status="Active")
        mock_repo.get_by_id.return_value = existing
        mock_repo.get_by_job_id.return_value = [other]  # one remaining

        service.delete_assignment("a1")

        mock_job_service.update_job_status.assert_not_called()

    def test_cancelled_remaining_assignments_do_not_keep_job_assigned(
        self, service, mock_repo, mock_job_service
    ):
        """Cancelled assignments must not count as 'remaining'."""
        existing = make_assignment_response(id="a1", job_id="job-1")
        cancelled = make_assignment_response(
            id="a2", job_id="job-1", status="Cancelled"
        )
        mock_repo.get_by_id.return_value = existing
        mock_repo.get_by_job_id.return_value = [cancelled]

        service.delete_assignment("a1")

        mock_job_service.update_job_status.assert_called_once_with("job-1", "Unassigned")
