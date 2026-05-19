"""
Shared test fixtures for the technician scheduling backend test suite.

Provides:
- FastAPI TestClient for integration tests
- Factory helpers for building domain DTOs in tests
- Shared mock objects for unit tests
"""

import pytest
from fastapi.testclient import TestClient

import sys
import os

# Ensure the backend root is on the path when running pytest from the repo root
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from main import app
from modules.technicians.schemas import TechnicianResponse
from modules.jobs.schemas import JobResponse
from modules.assignments.schemas import AssignmentCreate, AssignmentResponse
from modules.leaves.schemas import LeaveResponse


# ---------------------------------------------------------------------------
# FastAPI test client
# ---------------------------------------------------------------------------

@pytest.fixture(scope="session")
def client() -> TestClient:
    """
    Session-scoped FastAPI TestClient.
    Uses the real application with seeded in-memory repositories.
    """
    return TestClient(app)


# ---------------------------------------------------------------------------
# Domain DTO factories
# ---------------------------------------------------------------------------

def make_technician(
    id: str = "tech-001",
    name: str = "Arjun Mehta",
    region: str = "North",
    employment_type: str = "Full-Time",
    skills: list | None = None,
    status: str = "Active",
    shift_start: str = "08:00",
    shift_end: str = "17:00",
) -> TechnicianResponse:
    return TechnicianResponse(
        id=id,
        name=name,
        region=region,
        employmentType=employment_type,
        skills=skills if skills is not None else ["Solar O&M", "Inverter Maintenance"],
        status=status,
        shiftStart=shift_start,
        shiftEnd=shift_end,
    )


def make_job(
    id: str = "job-001",
    title: str = "Solar Panel Maintenance",
    description: str = "Routine maintenance",
    region: str = "North",
    required_skills: list | None = None,
    scheduled_date: str = "2026-06-01",
    estimated_duration: int = 8,
    priority: str = "High",
    status: str = "Pending",
) -> JobResponse:
    return JobResponse(
        id=id,
        title=title,
        description=description,
        region=region,
        requiredSkills=required_skills if required_skills is not None else ["Solar O&M"],
        scheduledDate=scheduled_date,
        estimatedDuration=estimated_duration,
        priority=priority,
        status=status,
    )


def make_assignment_create(
    technician_id: str = "tech-001",
    job_id: str = "job-001",
    assignment_date: str = "2026-06-01",
    start_time: str = "08:00",
    end_time: str = "12:00",
) -> AssignmentCreate:
    return AssignmentCreate(
        technicianId=technician_id,
        jobId=job_id,
        assignmentDate=assignment_date,
        startTime=start_time,
        endTime=end_time,
    )


def make_assignment_response(
    id: str = "assign-001",
    technician_id: str = "tech-001",
    job_id: str = "job-001",
    assignment_date: str = "2026-06-01",
    start_time: str = "08:00",
    end_time: str = "12:00",
    status: str = "Active",
) -> AssignmentResponse:
    return AssignmentResponse(
        id=id,
        technicianId=technician_id,
        jobId=job_id,
        assignmentDate=assignment_date,
        startTime=start_time,
        endTime=end_time,
        status=status,
    )


def make_leave(
    id: str = "leave-001",
    technician_id: str = "tech-001",
    leave_type: str = "Leave",
    start_date: str = "2026-06-10",
    end_date: str = "2026-06-12",
    notes: str | None = None,
) -> LeaveResponse:
    return LeaveResponse(
        id=id,
        technicianId=technician_id,
        type=leave_type,
        startDate=start_date,
        endDate=end_date,
        notes=notes,
    )
