"""
Assignment Service Interface - Abstract contract for assignment operations.

This interface defines the public API for assignment service operations.
All cross-module dependencies should use this interface, not the concrete implementation.
"""

from abc import ABC, abstractmethod
from typing import List, Optional
from modules.assignments.schemas import AssignmentResponse, AssignmentCreate


class AssignmentServiceInterface(ABC):
    """
    Abstract interface for assignment service operations.

    This interface ensures loose coupling between modules and enables:
    - Easy mocking for unit tests
    - Future implementation swapping
    - Clear contract definition
    - Microservice extraction readiness
    """

    @abstractmethod
    def get_all_assignments(self) -> List[AssignmentResponse]:
        """
        Retrieve all assignments.

        Returns:
            List[AssignmentResponse]: List of all assignment records
        """
        pass

    @abstractmethod
    def get_assignment_by_id(self, assignment_id: str) -> Optional[AssignmentResponse]:
        """
        Retrieve an assignment by ID.

        Args:
            assignment_id: UUID string identifier

        Returns:
            Optional[AssignmentResponse]: Assignment if found, None otherwise
        """
        pass

    @abstractmethod
    def create_assignment(self, assignment_data: AssignmentCreate) -> AssignmentResponse:
        """
        Create a new assignment with full validation and orchestration.

        ORCHESTRATION:
        - Validates technician exists
        - Validates job exists and is assignable
        - Validates technician has required skills
        - Validates no leave conflict
        - Validates no time overlap
        - Creates assignment
        - Updates job status to "Assigned"

        Args:
            assignment_data: Assignment creation data

        Returns:
            AssignmentResponse: The created assignment

        Raises:
            HTTPException: 404 if technician or job not found
            HTTPException: 400 if skill mismatch or invalid job state
            HTTPException: 409 if overlap or leave conflict
        """
        pass

    @abstractmethod
    def delete_assignment(self, assignment_id: str) -> bool:
        """
        Delete an assignment and update job status if needed.

        ORCHESTRATION:
        - Deletes the assignment
        - Checks remaining assignments for the job
        - Updates job status to "Unassigned" if no remaining assignments

        Args:
            assignment_id: UUID string identifier

        Returns:
            bool: True if deleted, False if not found
        """
        pass

    @abstractmethod
    def get_assignments_by_technician(
        self, technician_id: str
    ) -> List[AssignmentResponse]:
        """
        Get all assignments for a specific technician.

        Args:
            technician_id: UUID string of the technician

        Returns:
            List[AssignmentResponse]: List of assignments for the technician
        """
        pass
