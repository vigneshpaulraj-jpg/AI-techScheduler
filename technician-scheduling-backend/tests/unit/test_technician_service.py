"""
Unit tests for TechnicianService.

Tests the service layer in isolation using a mocked repository.
All repository interactions are replaced with unittest.mock.MagicMock.
"""

from unittest.mock import MagicMock
import pytest

from modules.technicians.service import TechnicianService
from tests.conftest import make_technician


# ---------------------------------------------------------------------------
# Fixtures
# ---------------------------------------------------------------------------

@pytest.fixture
def mock_repo():
    return MagicMock()


@pytest.fixture
def service(mock_repo):
    return TechnicianService(repository=mock_repo)


# ---------------------------------------------------------------------------
# get_all_technicians()
# ---------------------------------------------------------------------------

class TestGetAllTechnicians:
    def test_returns_all_technicians_from_repository(self, service, mock_repo):
        """Service delegates to repository.get_all() and returns the result."""
        expected = [make_technician("t1"), make_technician("t2")]
        mock_repo.get_all.return_value = expected

        result = service.get_all_technicians()

        mock_repo.get_all.assert_called_once()
        assert result == expected

    def test_returns_empty_list_when_no_technicians(self, service, mock_repo):
        mock_repo.get_all.return_value = []

        result = service.get_all_technicians()

        assert result == []

    def test_passes_through_repository_result_unchanged(self, service, mock_repo):
        """Service must not transform or filter the repository result."""
        technicians = [make_technician(id=f"t{i}") for i in range(5)]
        mock_repo.get_all.return_value = technicians

        result = service.get_all_technicians()

        assert len(result) == 5
        assert result is technicians  # same object, no copy


# ---------------------------------------------------------------------------
# get_technician_by_id()
# ---------------------------------------------------------------------------

class TestGetTechnicianById:
    def test_returns_technician_when_found(self, service, mock_repo):
        """Service returns the technician when repository finds it."""
        tech = make_technician("tech-42")
        mock_repo.get_by_id.return_value = tech

        result = service.get_technician_by_id("tech-42")

        mock_repo.get_by_id.assert_called_once_with("tech-42")
        assert result == tech

    def test_returns_none_when_not_found(self, service, mock_repo):
        """Service returns None when repository returns None."""
        mock_repo.get_by_id.return_value = None

        result = service.get_technician_by_id("nonexistent-id")

        assert result is None

    def test_passes_id_to_repository(self, service, mock_repo):
        """Service must forward the exact ID to the repository."""
        mock_repo.get_by_id.return_value = None
        target_id = "specific-uuid-string"

        service.get_technician_by_id(target_id)

        mock_repo.get_by_id.assert_called_once_with(target_id)
