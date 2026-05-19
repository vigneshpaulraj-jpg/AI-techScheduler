"""
Assignment Service - Orchestration layer for assignment operations.

ARCHITECTURAL ROLE:
- Acts as the transaction boundary and cross-module coordinator
- Fetches all required data via service interfaces ONLY
- Delegates validation to AssignmentValidator (pure, stateless)
- Interprets ValidationResult and raises appropriate HTTPExceptions
- Manages the create-assignment + update-job-status logical transaction

STRICT RULES:
- MUST NOT access repositories from other modules
- MUST NOT import concrete service implementations from other modules
- MUST use service interfaces for all cross-module data access
- MUST remain stateless (no mutable instance variables beyond injected deps)

INSTANCE SAFETY:
- This service is STATELESS
- Safe for multiple instantiations per request
- Thread-safe and reentrant
"""

import uuid
from typing import List, Optional

from fastapi import HTTPException, status

from modules.assignments.interfaces import AssignmentServiceInterface
from modules.assignments.repository import AssignmentRepository
from modules.assignments.validator import AssignmentValidator
from modules.assignments.schemas import AssignmentCreate, AssignmentResponse

# Cross-module dependencies — interfaces ONLY, never concrete implementations
from modules.technicians.interfaces import TechnicianServiceInterface
from modules.jobs.interfaces import JobServiceInterface
from modules.leaves.interfaces import LeaveServiceInterface


# ---------------------------------------------------------------------------
# Error code → HTTP status mapping
# ---------------------------------------------------------------------------
_ERROR_CODE_TO_HTTP_STATUS = {
    "SKILL_MISMATCH": status.HTTP_400_BAD_REQUEST,
    "INVALID_JOB_STATE": status.HTTP_400_BAD_REQUEST,
    "OVERLAP_CONFLICT": status.HTTP_409_CONFLICT,
    "LEAVE_CONFLICT": status.HTTP_409_CONFLICT,
}


class AssignmentService(AssignmentServiceInterface):
    """
    Concrete implementation of assignment service.

    ORCHESTRATION FLOW for create_assignment():
    ┌─────────────────────────────────────────────────────────────┐
    │ 1. Fetch technician via TechnicianServiceInterface          │
    │ 2. Fetch job via JobServiceInterface                        │
    │ 3. Fetch existing assignments (own repository)              │
    │ 4. Fetch leaves via LeaveServiceInterface                   │
    │ 5. Delegate to AssignmentValidator.validate()               │
    │ 6. Interpret ValidationResult → raise HTTPException if fail │
    │ 7. Create assignment in own repository                      │
    │ 8. Update job status via JobServiceInterface  ← boundary    │
    └─────────────────────────────────────────────────────────────┘

    Steps 7 and 8 form a logical transaction boundary.
    In a future database-backed implementation, these would be wrapped
    in a single DB transaction.
    """

    def __init__(
        self,
        repository: AssignmentRepository,
        validator: AssignmentValidator,
        technician_service: TechnicianServiceInterface,
        job_service: JobServiceInterface,
        leave_service: LeaveServiceInterface,
    ):
        """
        Initialize service with all required dependencies.

        All cross-module dependencies are injected as interfaces.
        No concrete implementations are imported or instantiated here.

        Args:
            repository: Assignment repository (own module only)
            validator: Pure stateless validator
            technician_service: Technician service interface
            job_service: Job service interface
            leave_service: Leave service interface
        """
        self.repository = repository
        self.validator = validator
        self.technician_service = technician_service
        self.job_service = job_service
        self.leave_service = leave_service

    # -------------------------------------------------------------------------
    # Read operations
    # -------------------------------------------------------------------------

    def get_all_assignments(self) -> List[AssignmentResponse]:
        """
        Retrieve all assignments.

        Returns:
            List[AssignmentResponse]: List of all assignment records
        """
        return self.repository.get_all()

    def get_assignment_by_id(self, assignment_id: str) -> Optional[AssignmentResponse]:
        """
        Retrieve an assignment by ID.

        Args:
            assignment_id: UUID string identifier

        Returns:
            Optional[AssignmentResponse]: Assignment if found, None otherwise
        """
        return self.repository.get_by_id(assignment_id)

    def get_assignments_by_technician(
        self, technician_id: str
    ) -> List[AssignmentResponse]:
        """
        Get all assignments for a specific technician.

        Args:
            technician_id: UUID string of the technician

        Returns:
            List[AssignmentResponse]: Assignments for the technician
        """
        return self.repository.get_by_technician_id(technician_id)

    # -------------------------------------------------------------------------
    # Write operations
    # -------------------------------------------------------------------------

    def create_assignment(
        self, assignment_data: AssignmentCreate
    ) -> AssignmentResponse:
        """
        Create a new assignment with full validation and orchestration.

        TRANSACTION BOUNDARY:
        Steps 7 (create assignment) and 8 (update job status) are treated as
        one logical operation. In a future DB-backed implementation, these
        would be wrapped in a single database transaction.

        ERROR MAPPING:
        - Technician not found → HTTP 404
        - Job not found        → HTTP 404
        - SKILL_MISMATCH       → HTTP 400
        - INVALID_JOB_STATE    → HTTP 400
        - OVERLAP_CONFLICT     → HTTP 409
        - LEAVE_CONFLICT       → HTTP 409

        Args:
            assignment_data: Assignment creation data

        Returns:
            AssignmentResponse: The created assignment

        Raises:
            HTTPException: With appropriate status code and detail message
        """
        # ------------------------------------------------------------------
        # Step 1: Fetch technician via TechnicianServiceInterface
        # ------------------------------------------------------------------
        technician = self.technician_service.get_technician_by_id(
            assignment_data.technicianId
        )
        if not technician:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Technician '{assignment_data.technicianId}' not found.",
            )

        # ------------------------------------------------------------------
        # Step 2: Fetch job via JobServiceInterface
        # ------------------------------------------------------------------
        job = self.job_service.get_job_by_id(assignment_data.jobId)
        if not job:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Job '{assignment_data.jobId}' not found.",
            )

        # ------------------------------------------------------------------
        # Step 3: Fetch existing assignments for this technician (own repo)
        # ------------------------------------------------------------------
        existing_assignments = self.repository.get_by_technician_id(
            assignment_data.technicianId
        )

        # ------------------------------------------------------------------
        # Step 4: Fetch leaves via LeaveServiceInterface
        # ------------------------------------------------------------------
        leaves = self.leave_service.get_leaves_by_technician(
            assignment_data.technicianId
        )

        # ------------------------------------------------------------------
        # Step 5: Delegate to pure validator — no exceptions raised here
        # ------------------------------------------------------------------
        validation_result = self.validator.validate(
            technician=technician,
            job=job,
            assignment_data=assignment_data,
            existing_assignments=existing_assignments,
            leaves=leaves,
        )

        # ------------------------------------------------------------------
        # Step 6: Interpret ValidationResult → raise HTTPException if invalid
        # ------------------------------------------------------------------
        if not validation_result.valid:
            http_status = _ERROR_CODE_TO_HTTP_STATUS.get(
                validation_result.error_code or "",
                status.HTTP_400_BAD_REQUEST,  # safe default
            )
            raise HTTPException(
                status_code=http_status,
                detail=validation_result.reason,
            )

        # ------------------------------------------------------------------
        # Step 7: Create assignment (start of logical transaction)
        # ------------------------------------------------------------------
        assignment_id = str(uuid.uuid4())
        new_assignment = AssignmentResponse(
            id=assignment_id,
            technicianId=assignment_data.technicianId,
            jobId=assignment_data.jobId,
            assignmentDate=assignment_data.assignmentDate,
            startTime=assignment_data.startTime,
            endTime=assignment_data.endTime,
            status="Active",
        )
        created = self.repository.create(new_assignment)

        # ------------------------------------------------------------------
        # Step 8: Update job status to "Assigned" via JobServiceInterface
        # TRANSACTION BOUNDARY: paired with step 7
        # ------------------------------------------------------------------
        self.job_service.update_job_status(assignment_data.jobId, "Assigned")

        return created

    def delete_assignment(self, assignment_id: str) -> bool:
        """
        Delete an assignment and update job status if no assignments remain.

        ORCHESTRATION:
        1. Fetch assignment to get jobId before deletion
        2. Delete the assignment
        3. Check remaining active assignments for the job
        4. If none remain, update job status to "Unassigned" via JobServiceInterface

        Args:
            assignment_id: UUID string identifier

        Returns:
            bool: True if deleted, False if not found
        """
        # Fetch before deletion to capture jobId
        assignment = self.repository.get_by_id(assignment_id)
        if not assignment:
            return False

        job_id = assignment.jobId

        # Delete the assignment
        self.repository.delete(assignment_id)

        # Check remaining active assignments for this job
        remaining = [
            a
            for a in self.repository.get_by_job_id(job_id)
            if a.status != "Cancelled"
        ]

        # Update job status based on remaining assignments
        if not remaining:
            self.job_service.update_job_status(job_id, "Unassigned")

        return True
