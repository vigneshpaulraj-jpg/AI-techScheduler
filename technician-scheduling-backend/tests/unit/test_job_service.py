"""
Unit tests for JobService.

Tests the service layer in isolation using a mocked repository.
Verifies UUID generation, default status assignment, and the
update_job_status pattern (business logic in service, standard repo.update()).
"""

from unittest.mock import MagicMock, call
import pytest

from modules.jobs.service import JobService
from modules.jobs.schemas import JobCreate
from tests.conftest import make_job


# ---------------------------------------------------------------------------
# Fixtures
# ---------------------------------------------------------------------------

@pytest.fixture
def mock_repo():
    return MagicMock()


@pytest.fixture
def service(mock_repo):
    return JobService(repository=mock_repo)


def make_job_create(**kwargs) -> JobCreate:
    defaults = dict(
        title="Solar Panel Maintenance",
        description="Routine maintenance",
        region="North",
        requiredSkills=["Solar O&M"],
        scheduledDate="2026-06-01",
        estimatedDuration=8,
        priority="High",
    )
    defaults.update(kwargs)
    return JobCreate(**defaults)


# ---------------------------------------------------------------------------
# get_all_jobs()
# ---------------------------------------------------------------------------

class TestGetAllJobs:
    def test_delegates_to_repository(self, service, mock_repo):
        expected = [make_job("j1"), make_job("j2")]
        mock_repo.get_all.return_value = expected

        result = service.get_all_jobs()

        mock_repo.get_all.assert_called_once()
        assert result == expected

    def test_returns_empty_list_when_no_jobs(self, service, mock_repo):
        mock_repo.get_all.return_value = []
        assert service.get_all_jobs() == []


# ---------------------------------------------------------------------------
# create_job()
# ---------------------------------------------------------------------------

class TestCreateJob:
    def test_generates_uuid_for_new_job(self, service, mock_repo):
        """Service must generate a UUID id for every new job."""
        job_data = make_job_create()
        mock_repo.create.side_effect = lambda j: j  # echo back what was passed

        result = service.create_job(job_data)

        assert result.id is not None
        assert len(result.id) == 36  # UUID4 string length

    def test_sets_default_status_to_pending(self, service, mock_repo):
        """New jobs must always start with status 'Pending'."""
        job_data = make_job_create()
        mock_repo.create.side_effect = lambda j: j

        result = service.create_job(job_data)

        assert result.status == "Pending"

    def test_passes_job_to_repository_create(self, service, mock_repo):
        """Service must call repository.create() with the constructed job."""
        job_data = make_job_create()
        created_job = make_job(id="new-id", status="Pending")
        mock_repo.create.return_value = created_job

        result = service.create_job(job_data)

        mock_repo.create.assert_called_once()
        assert result == created_job

    def test_each_job_gets_unique_uuid(self, service, mock_repo):
        """Two calls must produce different UUIDs."""
        mock_repo.create.side_effect = lambda j: j

        result1 = service.create_job(make_job_create())
        result2 = service.create_job(make_job_create())

        assert result1.id != result2.id

    def test_preserves_all_job_fields(self, service, mock_repo):
        """Service must not drop or alter any fields from JobCreate."""
        job_data = make_job_create(
            title="Custom Title",
            region="South",
            requiredSkills=["SCADA", "Electrical L2"],
            estimatedDuration=16,
            priority="Critical",
        )
        mock_repo.create.side_effect = lambda j: j

        result = service.create_job(job_data)

        assert result.title == "Custom Title"
        assert result.region == "South"
        assert result.requiredSkills == ["SCADA", "Electrical L2"]
        assert result.estimatedDuration == 16
        assert result.priority == "Critical"


# ---------------------------------------------------------------------------
# update_job_status()
# ---------------------------------------------------------------------------

class TestUpdateJobStatus:
    def test_fetches_job_then_calls_repository_update(self, service, mock_repo):
        """
        update_job_status() must:
        1. Fetch the job via repository.get_by_id()
        2. Call repository.update() with the modified job
        It must NOT call any custom repository method.
        """
        existing = make_job(id="job-1", status="Pending")
        mock_repo.get_by_id.return_value = existing
        mock_repo.update.side_effect = lambda id, j: j

        result = service.update_job_status("job-1", "Assigned")

        mock_repo.get_by_id.assert_called_once_with("job-1")
        mock_repo.update.assert_called_once()
        assert result.status == "Assigned"

    def test_returns_none_when_job_not_found(self, service, mock_repo):
        mock_repo.get_by_id.return_value = None

        result = service.update_job_status("nonexistent", "Assigned")

        assert result is None
        mock_repo.update.assert_not_called()

    def test_preserves_all_other_fields_when_updating_status(self, service, mock_repo):
        """Only the status field should change; all other fields must be preserved."""
        existing = make_job(
            id="job-1",
            title="Original Title",
            region="West",
            status="Pending",
        )
        mock_repo.get_by_id.return_value = existing
        mock_repo.update.side_effect = lambda id, j: j

        result = service.update_job_status("job-1", "Assigned")

        assert result.title == "Original Title"
        assert result.region == "West"
        assert result.status == "Assigned"

    def test_does_not_call_custom_update_status_method(self, service, mock_repo):
        """
        Contract compliance: business logic must live in the service.
        The repository must only be called via standard get_by_id() + update().
        """
        existing = make_job(id="job-1", status="Pending")
        mock_repo.get_by_id.return_value = existing
        mock_repo.update.side_effect = lambda id, j: j

        service.update_job_status("job-1", "Assigned")

        # Verify only standard contract methods were called
        assert not hasattr(mock_repo, "update_status") or \
               not mock_repo.update_status.called
