"""
Assignment Data Transfer Objects (DTOs).

These Pydantic models define the API contract for assignment endpoints.
"""

import re
from pydantic import BaseModel, Field, field_validator
from typing import Optional
from datetime import datetime


class AssignmentCreate(BaseModel):
    """
    Assignment creation request schema.

    This model represents the data required to create a new assignment.
    """

    technicianId: str = Field(..., description="UUID string of the technician to assign")
    jobId: str = Field(..., description="UUID string of the job to assign")
    assignmentDate: str = Field(
        ..., description="Date of the assignment in ISO 8601 format (YYYY-MM-DD)"
    )
    startTime: str = Field(
        ...,
        description="Assignment start time in 24-hour format (HH:MM)",
        pattern=r"^([01]\d|2[0-3]):([0-5]\d)$",
    )
    endTime: str = Field(
        ...,
        description="Assignment end time in 24-hour format (HH:MM)",
        pattern=r"^([01]\d|2[0-3]):([0-5]\d)$",
    )

    @field_validator("assignmentDate")
    @classmethod
    def validate_date_format(cls, v: str) -> str:
        """
        Validate date format is YYYY-MM-DD (ISO 8601).

        Args:
            v: Date string to validate

        Returns:
            str: Validated date string

        Raises:
            ValueError: If date format is invalid
        """
        try:
            datetime.fromisoformat(v)
        except ValueError:
            raise ValueError(
                f"Date must be in ISO 8601 format (YYYY-MM-DD), got: {v}"
            )
        return v

    @field_validator("startTime", "endTime")
    @classmethod
    def validate_time_format(cls, v: str) -> str:
        """
        Validate time format is HH:MM in 24-hour format.

        Args:
            v: Time string to validate

        Returns:
            str: Validated time string

        Raises:
            ValueError: If time format is invalid
        """
        pattern = r"^([01]\d|2[0-3]):([0-5]\d)$"
        if not re.match(pattern, v):
            raise ValueError(
                f"Time must be in 24-hour format HH:MM (00:00 to 23:59), got: {v}"
            )
        return v

    class Config:
        json_schema_extra = {
            "example": {
                "technicianId": "tech-001",
                "jobId": "job-001",
                "assignmentDate": "2024-02-15",
                "startTime": "08:00",
                "endTime": "17:00",
            }
        }


class AssignmentResponse(BaseModel):
    """
    Assignment response schema.

    This model represents an assignment entity in API responses.
    """

    id: str = Field(..., description="UUID string identifier")
    technicianId: str = Field(..., description="UUID string of the assigned technician")
    jobId: str = Field(..., description="UUID string of the assigned job")
    assignmentDate: str = Field(
        ..., description="Date of the assignment in ISO 8601 format (YYYY-MM-DD)"
    )
    startTime: str = Field(
        ..., description="Assignment start time in 24-hour format (HH:MM)"
    )
    endTime: str = Field(
        ..., description="Assignment end time in 24-hour format (HH:MM)"
    )
    status: str = Field(
        ..., description="Assignment status: Active, Completed, Cancelled"
    )

    @field_validator("assignmentDate")
    @classmethod
    def validate_date_format(cls, v: str) -> str:
        """Validate date format is YYYY-MM-DD (ISO 8601)."""
        try:
            datetime.fromisoformat(v)
        except ValueError:
            raise ValueError(
                f"Date must be in ISO 8601 format (YYYY-MM-DD), got: {v}"
            )
        return v

    @field_validator("startTime", "endTime")
    @classmethod
    def validate_time_format(cls, v: str) -> str:
        """Validate time format is HH:MM in 24-hour format."""
        pattern = r"^([01]\d|2[0-3]):([0-5]\d)$"
        if not re.match(pattern, v):
            raise ValueError(
                f"Time must be in 24-hour format HH:MM (00:00 to 23:59), got: {v}"
            )
        return v

    @field_validator("status")
    @classmethod
    def validate_status(cls, v: str) -> str:
        """Validate status is one of the allowed values."""
        allowed_statuses = ["Active", "Completed", "Cancelled"]
        if v not in allowed_statuses:
            raise ValueError(
                f"Status must be one of {allowed_statuses}, got: {v}"
            )
        return v

    class Config:
        json_schema_extra = {
            "example": {
                "id": "550e8400-e29b-41d4-a716-446655440000",
                "technicianId": "tech-001",
                "jobId": "job-001",
                "assignmentDate": "2024-02-15",
                "startTime": "08:00",
                "endTime": "17:00",
                "status": "Active",
            }
        }


class ValidationResult(BaseModel):
    """
    Validation result returned by AssignmentValidator.

    PURE DATA OBJECT:
    - Carries validation outcome and reason
    - Never raises exceptions
    - Interpreted by AssignmentService to produce HTTP errors

    Fields:
        valid: Whether the assignment passed all validation rules
        reason: Human-readable explanation when valid=False
        error_code: Machine-readable code for error mapping in service layer
    """

    valid: bool = Field(..., description="Whether the assignment is valid")
    reason: Optional[str] = Field(
        None, description="Reason for validation failure (None if valid)"
    )
    error_code: Optional[str] = Field(
        None,
        description=(
            "Machine-readable error code: "
            "SKILL_MISMATCH | OVERLAP_CONFLICT | LEAVE_CONFLICT | INVALID_JOB_STATE"
        ),
    )
