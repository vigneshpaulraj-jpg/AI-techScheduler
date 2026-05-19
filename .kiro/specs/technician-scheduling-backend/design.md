# Design Document: Technician Scheduling Backend

## Overview

The Technician Scheduling Backend is a production-grade REST API service built with FastAPI that manages technicians, jobs, assignments, leave/unavailability, skills, and dashboard aggregation. The system follows a **modular monolith architecture** designed for future microservice decomposition to AWS ECS Fargate.

### Core Design Principles

1. **Modular Monolith**: Self-contained modules with clear boundaries, each following router → service → repository pattern
2. **Dependency Injection**: Centralized DI configuration with service interfaces to enable loose coupling
3. **One-Way Dependencies**: Strict dependency flow preventing circular dependencies (DAG structure)
4. **Stateless Services**: Request-scoped, thread-safe services with no mutable state across requests
5. **Interface-Based Contracts**: All inter-module communication through abstract service interfaces
6. **Repository Abstraction**: Data access layer isolated from business logic for future database integration

### Technology Stack

- **Framework**: FastAPI (async-capable REST API framework)
- **Validation**: Pydantic v2 (DTOs, request/response schemas)
- **Service Interfaces**: Python ABC (Abstract Base Classes)
- **Dependency Injection**: FastAPI Depends + centralized wiring in `core/dependencies.py`
- **Data Storage**: In-memory (Python dictionaries/lists) with repository abstraction
- **ID Generation**: UUID4 strings for all entities
- **Date Format**: ISO 8601 (YYYY-MM-DD) for dates, 24-hour format (HH:MM) for times

### Architecture Goals

This design supports:
- **Independent module testing** through interface mocking
- **Future microservice extraction** with minimal refactoring
- **Horizontal scalability** through stateless service design
- **Type safety** with comprehensive type hints and Pydantic validation
- **Clean separation** between API contracts (DTOs) and business logic



## Architecture

### High-Level Architecture Diagram

```mermaid
graph TB
    Client[Frontend Client]
    
    subgraph "FastAPI Application"
        subgraph "Router Layer"
            TR[Technicians Router]
            JR[Jobs Router]
            AR[Assignments Router]
            LR[Leaves Router]
            SR[Skills Router]
            BR[BFF Router]
        end
        
        subgraph "Service Interface Layer"
            TSI[TechnicianServiceInterface]
            JSI[JobServiceInterface]
            ASI[AssignmentServiceInterface]
            LSI[LeaveServiceInterface]
            SSI[SkillServiceInterface]
        end
        
        subgraph "Service Implementation Layer"
            TS[TechnicianService]
            JS[JobService]
            AS[AssignmentService]
            LS[LeaveService]
            SS[SkillService]
            BS[BFFService]
            AV[AssignmentValidator]
        end
        
        subgraph "Repository Layer"
            TRepo[TechnicianRepository]
            JRepo[JobRepository]
            ARepo[AssignmentRepository]
            LRepo[LeaveRepository]
            SRepo[SkillRepository]
        end
        
        subgraph "Data Layer"
            Store[(In-Memory Store)]
        end
        
        subgraph "Core Infrastructure"
            DI[Dependency Injection<br/>core/dependencies.py]
        end
    end
    
    Client -->|HTTP| TR
    Client -->|HTTP| JR
    Client -->|HTTP| AR
    Client -->|HTTP| LR
    Client -->|HTTP| SR
    Client -->|HTTP| BR
    
    TR -->|Depends| TSI
    JR -->|Depends| JSI
    AR -->|Depends| ASI
    LR -->|Depends| LSI
    SR -->|Depends| SSI
    BR -->|Aggregates| TSI
    BR -->|Aggregates| JSI
    BR -->|Aggregates| ASI
    BR -->|Aggregates| LSI
    
    TSI -.implements.-> TS
    JSI -.implements.-> JS
    ASI -.implements.-> AS
    LSI -.implements.-> LS
    SSI -.implements.-> SS
    
    AS -->|Depends| TSI
    AS -->|Depends| JSI
    AS -->|Depends| LSI
    AS -->|Uses| AV
    
    TS --> TRepo
    JS --> JRepo
    AS --> ARepo
    LS --> LRepo
    SS --> SRepo
    
    TRepo --> Store
    JRepo --> Store
    ARepo --> Store
    LRepo --> Store
    SRepo --> Store
    
    DI -.wires.-> TSI
    DI -.wires.-> JSI
    DI -.wires.-> ASI
    DI -.wires.-> LSI
    DI -.wires.-> SSI
```

### Dependency Flow Rules

The architecture enforces strict one-way dependency flow to prevent circular dependencies:

1. **Router → Service Interface**: Routers depend only on abstract service interfaces
2. **Service Interface → Service Implementation**: Concrete services implement their interfaces
3. **Service → Repository**: Services depend on their own repositories
4. **Service → Service Interface**: Cross-module dependencies use interfaces only
5. **Repository → Data Store**: Repositories access the in-memory store

**Prohibited Patterns:**
- ❌ Router → Concrete Service (bypasses interface)
- ❌ Service → Router (reverse dependency)
- ❌ Repository → Service (reverse dependency)
- ❌ Module A → Module B → Module A (circular dependency)
- ❌ Service → Repository of another module (breaks encapsulation)

### Folder Structure

```
technician-scheduling-backend/
├── main.py                          # FastAPI application entry point
├── core/
│   ├── __init__.py
│   ├── dependencies.py              # Centralized DI configuration
│   ├── config.py                    # Application configuration
│   └── validation.py                # Architecture validation (repository contracts, etc.)
├── shared/
│   ├── __init__.py
│   ├── repository.py                # RepositoryInterface[T] base class (MANDATORY)
│   ├── utils.py                     # Pure utility functions
│   ├── constants.py                 # Shared constants
│   └── exceptions.py                # Custom exception classes
├── modules/
│   ├── __init__.py
│   ├── technicians/
│   │   ├── __init__.py
│   │   ├── router.py                # FastAPI router with endpoints
│   │   ├── interfaces.py            # TechnicianServiceInterface (ABC)
│   │   ├── service.py               # TechnicianService implementation
│   │   ├── repository.py            # TechnicianRepository
│   │   └── schemas.py               # Pydantic models (DTOs)
│   ├── jobs/
│   │   ├── __init__.py
│   │   ├── router.py
│   │   ├── interfaces.py            # JobServiceInterface (ABC)
│   │   ├── service.py               # JobService implementation
│   │   ├── repository.py            # JobRepository
│   │   └── schemas.py               # Pydantic models (DTOs)
│   ├── assignments/
│   │   ├── __init__.py
│   │   ├── router.py
│   │   ├── interfaces.py            # AssignmentServiceInterface (ABC)
│   │   ├── service.py               # AssignmentService (orchestrator)
│   │   ├── validator.py             # AssignmentValidator (pure logic)
│   │   ├── repository.py            # AssignmentRepository
│   │   └── schemas.py               # Pydantic models (DTOs)
│   ├── leaves/
│   │   ├── __init__.py
│   │   ├── router.py
│   │   ├── interfaces.py            # LeaveServiceInterface (ABC)
│   │   ├── service.py               # LeaveService implementation
│   │   ├── repository.py            # LeaveRepository
│   │   └── schemas.py               # Pydantic models (DTOs)
│   ├── skills/
│   │   ├── __init__.py
│   │   ├── router.py
│   │   ├── interfaces.py            # SkillServiceInterface (ABC)
│   │   ├── service.py               # SkillService implementation
│   │   ├── repository.py            # SkillRepository
│   │   └── schemas.py               # Pydantic models (DTOs)
│   └── bff/
│       ├── __init__.py
│       ├── router.py                # BFF aggregation endpoint
│       ├── service.py               # BFFService (no interface needed)
│       └── schemas.py               # Aggregated response schema
└── tests/
    ├── __init__.py
    ├── unit/                        # Unit tests with mocked dependencies
    ├── integration/                 # Integration tests
    └── property/                    # Property-based tests
```

### Module Boundaries

Each module is self-contained with:
- **Public API**: Service interface in `interfaces.py`
- **Implementation**: Concrete service in `service.py`
- **Data Access**: Repository in `repository.py`
- **HTTP Layer**: Router in `router.py`
- **Contracts**: Pydantic schemas in `schemas.py`

**Inter-Module Communication Rules:**
1. Modules communicate ONLY through service interfaces
2. No direct repository access across modules
3. No imports of concrete service implementations across modules
4. Dependency injection wires interfaces to implementations at startup



## Components and Interfaces

### 1. Technicians Module

**Purpose**: Manage technician records and provide technician data to other modules.

**Service Interface** (`modules/technicians/interfaces.py`):

```python
from abc import ABC, abstractmethod
from typing import List, Optional
from modules.technicians.schemas import TechnicianResponse

class TechnicianServiceInterface(ABC):
    """Abstract interface for technician service operations."""
    
    @abstractmethod
    def get_all_technicians(self) -> List[TechnicianResponse]:
        """Retrieve all technicians."""
        pass
    
    @abstractmethod
    def get_technician_by_id(self, technician_id: str) -> Optional[TechnicianResponse]:
        """Retrieve a technician by ID. Returns None if not found."""
        pass
```

**Service Implementation** (`modules/technicians/service.py`):

```python
from typing import List, Optional
from modules.technicians.interfaces import TechnicianServiceInterface
from modules.technicians.repository import TechnicianRepository
from modules.technicians.schemas import TechnicianResponse

class TechnicianService(TechnicianServiceInterface):
    """Concrete implementation of technician service."""
    
    def __init__(self, repository: TechnicianRepository):
        self.repository = repository
    
    def get_all_technicians(self) -> List[TechnicianResponse]:
        return self.repository.get_all()
    
    def get_technician_by_id(self, technician_id: str) -> Optional[TechnicianResponse]:
        return self.repository.get_by_id(technician_id)
```

**Repository** (`modules/technicians/repository.py`):

```python
from typing import List, Optional, Dict
from shared.repository import RepositoryInterface
from modules.technicians.schemas import TechnicianResponse

class TechnicianRepository(RepositoryInterface[TechnicianResponse]):
    """
    Data access layer for technicians.
    
    MANDATORY: Implements RepositoryInterface[TechnicianResponse]
    """
    
    def __init__(self):
        self._store: Dict[str, TechnicianResponse] = {}
        self._seed_data()
    
    def get_all(self) -> List[TechnicianResponse]:
        return list(self._store.values())
    
    def get_by_id(self, technician_id: str) -> Optional[TechnicianResponse]:
        return self._store.get(technician_id)
    
    def _seed_data(self):
        # Pre-seed 15+ technician records
        pass
```

**Router** (`modules/technicians/router.py`):

```python
from fastapi import APIRouter, Depends, HTTPException
from typing import List
from modules.technicians.interfaces import TechnicianServiceInterface
from modules.technicians.schemas import TechnicianResponse
from core.dependencies import get_technician_service

router = APIRouter(prefix="/technicians", tags=["technicians"])

@router.get("", response_model=List[TechnicianResponse])
def get_technicians(
    service: TechnicianServiceInterface = Depends(get_technician_service)
):
    return service.get_all_technicians()

@router.get("/{technician_id}", response_model=TechnicianResponse)
def get_technician(
    technician_id: str,
    service: TechnicianServiceInterface = Depends(get_technician_service)
):
    technician = service.get_technician_by_id(technician_id)
    if not technician:
        raise HTTPException(status_code=404, detail="Technician not found")
    return technician
```

**Schemas** (`modules/technicians/schemas.py`):

```python
from pydantic import BaseModel, Field
from typing import List

class TechnicianResponse(BaseModel):
    id: str = Field(..., description="UUID string")
    name: str
    region: str
    employmentType: str
    skills: List[str]
    status: str
    shiftStart: str = Field(..., description="24-hour format HH:MM")
    shiftEnd: str = Field(..., description="24-hour format HH:MM")
```

---

### 2. Jobs Module

**Purpose**: Manage job records and provide job data to other modules.

**Service Interface** (`modules/jobs/interfaces.py`):

```python
from abc import ABC, abstractmethod
from typing import List, Optional
from modules.jobs.schemas import JobResponse, JobCreate

class JobServiceInterface(ABC):
    """Abstract interface for job service operations."""
    
    @abstractmethod
    def get_all_jobs(self) -> List[JobResponse]:
        """Retrieve all jobs."""
        pass
    
    @abstractmethod
    def get_job_by_id(self, job_id: str) -> Optional[JobResponse]:
        """Retrieve a job by ID. Returns None if not found."""
        pass
    
    @abstractmethod
    def create_job(self, job_data: JobCreate) -> JobResponse:
        """Create a new job."""
        pass
    
    @abstractmethod
    def update_job_status(self, job_id: str, status: str) -> Optional[JobResponse]:
        """Update job status. Returns None if job not found."""
        pass
```

**Service Implementation** (`modules/jobs/service.py`):

```python
import uuid
**Service Implementation** (`modules/jobs/service.py`):

```python
import uuid
from typing import List, Optional
from modules.jobs.interfaces import JobServiceInterface
from modules.jobs.repository import JobRepository
from modules.jobs.schemas import JobResponse, JobCreate

class JobService(JobServiceInterface):
    """
    Concrete implementation of job service.
    
    BUSINESS LOGIC LAYER:
    - Handles all business-specific operations (like status updates)
    - Uses standard repository contract methods only
    - Does NOT rely on custom repository methods
    """
    
    def __init__(self, repository: JobRepository):
        self.repository = repository
    
    def get_all_jobs(self) -> List[JobResponse]:
        return self.repository.get_all()
    
    def get_job_by_id(self, job_id: str) -> Optional[JobResponse]:
        return self.repository.get_by_id(job_id)
    
    def create_job(self, job_data: JobCreate) -> JobResponse:
        job_id = str(uuid.uuid4())
        job = JobResponse(
            id=job_id,
            status="Unassigned",  # Default status
            **job_data.model_dump()
        )
        return self.repository.create(job)
    
    def update_job_status(self, job_id: str, status: str) -> Optional[JobResponse]:
        """
        Update job status - BUSINESS LOGIC in service layer.
        
        CONTRACT COMPLIANCE:
        - Fetches job using repository.get_by_id()
        - Creates updated entity using Pydantic model_copy()
        - Persists using standard repository.update() method
        - Does NOT use custom repository methods
        """
        job = self.repository.get_by_id(job_id)
        if not job:
            return None
        
        # Business logic: Create updated job with new status
        updated_job = job.model_copy(update={"status": status})
        
        # Persist using standard repository contract
        return self.repository.update(job_id, updated_job)
```

**Repository** (`modules/jobs/repository.py`):

```python
from typing import List, Optional, Dict
from shared.repository import RepositoryInterface
from modules.jobs.schemas import JobResponse

class JobRepository(RepositoryInterface[JobResponse]):
    """
    Data access layer for jobs.
    
    MANDATORY: Implements RepositoryInterface[JobResponse]
    
    CONTRACT COMPLIANCE:
    - Implements standard update(entity_id, entity) method
    - Does NOT expose business-specific methods like update_status()
    - All business logic handled in service layer
    """
    
    def __init__(self):
        self._store: Dict[str, JobResponse] = {}
        self._seed_data()
    
    def get_all(self) -> List[JobResponse]:
        """Implements RepositoryInterface.get_all()"""
        return list(self._store.values())
    
    def get_by_id(self, job_id: str) -> Optional[JobResponse]:
        """Implements RepositoryInterface.get_by_id()"""
        return self._store.get(job_id)
    
    def create(self, job: JobResponse) -> JobResponse:
        """Implements RepositoryInterface.create()"""
        self._store[job.id] = job
        return job
    
    def update(self, job_id: str, job: JobResponse) -> Optional[JobResponse]:
        """
        Implements RepositoryInterface.update()
        
        CONTRACT COMPLIANCE: Standard update method that accepts full entity.
        Business logic (like status updates) is handled in service layer.
        """
        if job_id in self._store:
            self._store[job_id] = job
            return job
        return None
    
    def delete(self, job_id: str) -> bool:
        """Implements RepositoryInterface.delete()"""
        if job_id in self._store:
            del self._store[job_id]
            return True
        return False
    
    def _seed_data(self):
        """Pre-populate store with 20+ job records."""
        # Seed implementation
        pass
```

**Router** (`modules/jobs/router.py`):

```python
from fastapi import APIRouter, Depends, HTTPException, status
from typing import List
from modules.jobs.interfaces import JobServiceInterface
from modules.jobs.schemas import JobResponse, JobCreate
from core.dependencies import get_job_service

router = APIRouter(prefix="/jobs", tags=["jobs"])

@router.get("", response_model=List[JobResponse])
def get_jobs(
    service: JobServiceInterface = Depends(get_job_service)
):
    return service.get_all_jobs()

@router.post("", response_model=JobResponse, status_code=status.HTTP_201_CREATED)
def create_job(
    job_data: JobCreate,
    service: JobServiceInterface = Depends(get_job_service)
):
    return service.create_job(job_data)
```

**Schemas** (`modules/jobs/schemas.py`):

```python
from pydantic import BaseModel, Field
from typing import List

class JobCreate(BaseModel):
    title: str
    type: str = Field(..., description="One of: Maintenance, Inspection, Repair")
    site: str
    requiredSkills: List[str]
    startDate: str = Field(..., description="ISO 8601 format YYYY-MM-DD")
    endDate: str = Field(..., description="ISO 8601 format YYYY-MM-DD")
    effortDays: int

class JobResponse(BaseModel):
    id: str = Field(..., description="UUID string")
    title: str
    type: str
    site: str
    requiredSkills: List[str]
    startDate: str
    endDate: str
    effortDays: int
    status: str = Field(..., description="One of: Assigned, Unassigned")
```

---

### 3. Assignments Module

**Purpose**: Orchestrate assignment creation with validation, manage assignment lifecycle, and coordinate with other modules.

**Service Interface** (`modules/assignments/interfaces.py`):

```python
from abc import ABC, abstractmethod
from typing import List, Optional
from modules.assignments.schemas import AssignmentResponse, AssignmentCreate

class AssignmentServiceInterface(ABC):
    """Abstract interface for assignment service operations."""
    
    @abstractmethod
    def get_all_assignments(self) -> List[AssignmentResponse]:
        """Retrieve all assignments."""
        pass
    
    @abstractmethod
    def create_assignment(self, assignment_data: AssignmentCreate) -> AssignmentResponse:
        """Create a new assignment with validation."""
        pass
    
    @abstractmethod
    def delete_assignment(self, assignment_id: str) -> bool:
        """Delete an assignment and update job status. Returns True if deleted."""
        pass
    
    @abstractmethod
    def get_assignments_by_technician(self, technician_id: str) -> List[AssignmentResponse]:
        """Get all assignments for a specific technician."""
        pass
    
    @abstractmethod
    def get_assignments_by_job(self, job_id: str) -> List[AssignmentResponse]:
        """Get all assignments for a specific job."""
        pass
```

**Service Implementation** (`modules/assignments/service.py`):

```python
import uuid
from typing import List, Optional
from fastapi import HTTPException, status
from modules.assignments.interfaces import AssignmentServiceInterface
from modules.assignments.repository import AssignmentRepository
from modules.assignments.validator import AssignmentValidator
from modules.assignments.schemas import AssignmentResponse, AssignmentCreate
from modules.technicians.interfaces import TechnicianServiceInterface
from modules.jobs.interfaces import JobServiceInterface
from modules.leaves.interfaces import LeaveServiceInterface

class AssignmentService(AssignmentServiceInterface):
    """
    Orchestrator for assignment operations.
    Coordinates between technicians, jobs, leaves, and validation logic.
    """
    
    def __init__(
        self,
        repository: AssignmentRepository,
        validator: AssignmentValidator,
        technician_service: TechnicianServiceInterface,
        job_service: JobServiceInterface,
        leave_service: LeaveServiceInterface
    ):
        self.repository = repository
        self.validator = validator
        self.technician_service = technician_service
        self.job_service = job_service
        self.leave_service = leave_service
    
    def get_all_assignments(self) -> List[AssignmentResponse]:
        return self.repository.get_all()
    
    def create_assignment(self, assignment_data: AssignmentCreate) -> AssignmentResponse:
        # Fetch required data from other modules
        technician = self.technician_service.get_technician_by_id(assignment_data.technicianId)
        if not technician:
            raise HTTPException(status_code=404, detail="Technician not found")
        
        job = self.job_service.get_job_by_id(assignment_data.jobId)
        if not job:
            raise HTTPException(status_code=404, detail="Job not found")
        
        existing_assignments = self.get_assignments_by_technician(assignment_data.technicianId)
        leaves = self.leave_service.get_leaves_by_technician(assignment_data.technicianId)
        
        # Delegate validation to pure validator
        validation_result = self.validator.validate_assignment(
            technician=technician,
            job=job,
            assignment_data=assignment_data,
            existing_assignments=existing_assignments,
            leaves=leaves
        )
        
        if not validation_result.is_valid:
            raise HTTPException(
                status_code=validation_result.status_code,
                detail=validation_result.error_message
            )
        
        # Create assignment
        assignment_id = str(uuid.uuid4())
        assignment = AssignmentResponse(
            id=assignment_id,
            **assignment_data.model_dump()
        )
        created_assignment = self.repository.create(assignment)
        
        # Update job status to "Assigned"
        self.job_service.update_job_status(assignment_data.jobId, "Assigned")
        
        return created_assignment
    
    def delete_assignment(self, assignment_id: str) -> bool:
        assignment = self.repository.get_by_id(assignment_id)
        if not assignment:
            return False
        
        # Delete the assignment
        self.repository.delete(assignment_id)
        
        # Check remaining assignments for this job
        remaining_assignments = self.get_assignments_by_job(assignment.jobId)
        
        # Update job status based on remaining assignments
        if len(remaining_assignments) == 0:
            self.job_service.update_job_status(assignment.jobId, "Unassigned")
        
        return True
    
    def get_assignments_by_technician(self, technician_id: str) -> List[AssignmentResponse]:
        return self.repository.get_by_technician_id(technician_id)
    
    def get_assignments_by_job(self, job_id: str) -> List[AssignmentResponse]:
        return self.repository.get_by_job_id(job_id)
```

**Validator** (`modules/assignments/validator.py`):

```python
from datetime import datetime
from typing import List
from pydantic import BaseModel
from shared.utils import check_date_overlap
from modules.technicians.schemas import TechnicianResponse
from modules.jobs.schemas import JobResponse
from modules.assignments.schemas import AssignmentCreate, AssignmentResponse
from modules.leaves.schemas import LeaveResponse

class ValidationResult(BaseModel):
    is_valid: bool
    error_message: str = ""
    status_code: int = 200

class AssignmentValidator:
    """
    Pure, stateless validator for assignment business rules.
    No direct data access - all data passed as parameters.
    
    DRY PRINCIPLE: Uses shared utility check_date_overlap() to avoid duplication.
    """
    
    def validate_assignment(
        self,
        technician: TechnicianResponse,
        job: JobResponse,
        assignment_data: AssignmentCreate,
        existing_assignments: List[AssignmentResponse],
        leaves: List[LeaveResponse]
    ) -> ValidationResult:
        """Validate all assignment business rules."""
        
        # Rule 1: Technician must have required skills
        if not self._has_required_skills(technician, job):
            return ValidationResult(
                is_valid=False,
                error_message="Technician does not have required skills",
                status_code=400
            )
        
        # Rule 2: No overlapping assignments
        if self._has_overlapping_assignment(assignment_data, existing_assignments):
            return ValidationResult(
                is_valid=False,
                error_message="Technician has overlapping assignment",
                status_code=409
            )
        
        # Rule 3: No leave during assignment period
        if self._has_leave_conflict(assignment_data, leaves):
            return ValidationResult(
                is_valid=False,
                error_message="Technician is on leave during this period",
                status_code=409
            )
        
        return ValidationResult(is_valid=True)
    
    def _has_required_skills(self, technician: TechnicianResponse, job: JobResponse) -> bool:
        """Check if technician has at least one required skill."""
        technician_skills = set(technician.skills)
        required_skills = set(job.requiredSkills)
        return bool(technician_skills & required_skills)
    
    def _has_overlapping_assignment(
        self,
        assignment_data: AssignmentCreate,
        existing_assignments: List[AssignmentResponse]
    ) -> bool:
        """
        Check for overlapping assignments.
        
        DRY PRINCIPLE: Uses shared utility check_date_overlap() from shared/utils.py
        """
        for existing in existing_assignments:
            if check_date_overlap(
                assignment_data.startDate,
                assignment_data.endDate,
                existing.startDate,
                existing.endDate
            ):
                return True
        
        return False
    
    def _has_leave_conflict(
        self,
        assignment_data: AssignmentCreate,
        leaves: List[LeaveResponse]
    ) -> bool:
        """
        Check for leave conflicts.
        
        DRY PRINCIPLE: Uses shared utility check_date_overlap() from shared/utils.py
        """
        for leave in leaves:
            if check_date_overlap(
                assignment_data.startDate,
                assignment_data.endDate,
                leave.startDate,
                leave.endDate
            ):
                return True
        
        return False
```

**Repository** (`modules/assignments/repository.py`):

```python
from typing import List, Optional, Dict
from shared.repository import RepositoryInterface
from modules.assignments.schemas import AssignmentResponse

class AssignmentRepository(RepositoryInterface[AssignmentResponse]):
    """
    Data access layer for assignments.
    
    MANDATORY: Implements RepositoryInterface[AssignmentResponse]
    """
    
    def __init__(self):
        self._store: Dict[str, AssignmentResponse] = {}
        self._seed_data()
    
    def get_all(self) -> List[AssignmentResponse]:
        return list(self._store.values())
    
    def get_by_id(self, assignment_id: str) -> Optional[AssignmentResponse]:
        return self._store.get(assignment_id)
    
    def create(self, assignment: AssignmentResponse) -> AssignmentResponse:
        self._store[assignment.id] = assignment
        return assignment
    
    def delete(self, assignment_id: str) -> bool:
        if assignment_id in self._store:
            del self._store[assignment_id]
            return True
        return False
    
    def get_by_technician_id(self, technician_id: str) -> List[AssignmentResponse]:
        return [a for a in self._store.values() if a.technicianId == technician_id]
    
    def get_by_job_id(self, job_id: str) -> List[AssignmentResponse]:
        return [a for a in self._store.values() if a.jobId == job_id]
    
    def _seed_data(self):
        # Pre-seed 10+ assignment records
        pass
```

**Router** (`modules/assignments/router.py`):

```python
from fastapi import APIRouter, Depends, HTTPException, status
from typing import List
from modules.assignments.interfaces import AssignmentServiceInterface
from modules.assignments.schemas import AssignmentResponse, AssignmentCreate
from core.dependencies import get_assignment_service

router = APIRouter(prefix="/assignments", tags=["assignments"])

@router.get("", response_model=List[AssignmentResponse])
def get_assignments(
    service: AssignmentServiceInterface = Depends(get_assignment_service)
):
    return service.get_all_assignments()

@router.post("", response_model=AssignmentResponse, status_code=status.HTTP_201_CREATED)
def create_assignment(
    assignment_data: AssignmentCreate,
    service: AssignmentServiceInterface = Depends(get_assignment_service)
):
    return service.create_assignment(assignment_data)

@router.delete("/{assignment_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_assignment(
    assignment_id: str,
    service: AssignmentServiceInterface = Depends(get_assignment_service)
):
    if not service.delete_assignment(assignment_id):
        raise HTTPException(status_code=404, detail="Assignment not found")
```

**Schemas** (`modules/assignments/schemas.py`):

```python
from pydantic import BaseModel, Field

class AssignmentCreate(BaseModel):
    jobId: str
    technicianId: str
    startDate: str = Field(..., description="ISO 8601 format YYYY-MM-DD")
    endDate: str = Field(..., description="ISO 8601 format YYYY-MM-DD")

class AssignmentResponse(BaseModel):
    id: str = Field(..., description="UUID string")
    jobId: str
    technicianId: str
    startDate: str
    endDate: str
```

---

### 4. Leaves Module

**Purpose**: Manage technician leave and unavailability records.

**Service Interface** (`modules/leaves/interfaces.py`):

```python
from abc import ABC, abstractmethod
from typing import List, Optional
from modules.leaves.schemas import LeaveResponse, LeaveCreate

class LeaveServiceInterface(ABC):
    """Abstract interface for leave service operations."""
    
    @abstractmethod
    def get_all_leaves(self) -> List[LeaveResponse]:
        """Retrieve all leave records."""
        pass
    
    @abstractmethod
    def create_leave(self, leave_data: LeaveCreate) -> LeaveResponse:
        """Create a new leave record."""
        pass
    
    @abstractmethod
    def get_leaves_by_technician(self, technician_id: str) -> List[LeaveResponse]:
        """Get all leave records for a specific technician."""
        pass
```

**Service Implementation** (`modules/leaves/service.py`):

```python
import uuid
from typing import List
from modules.leaves.interfaces import LeaveServiceInterface
from modules.leaves.repository import LeaveRepository
from modules.leaves.schemas import LeaveResponse, LeaveCreate

class LeaveService(LeaveServiceInterface):
    """Concrete implementation of leave service."""
    
    def __init__(self, repository: LeaveRepository):
        self.repository = repository
    
    def get_all_leaves(self) -> List[LeaveResponse]:
        return self.repository.get_all()
    
    def create_leave(self, leave_data: LeaveCreate) -> LeaveResponse:
        leave_id = str(uuid.uuid4())
        leave = LeaveResponse(
            id=leave_id,
            **leave_data.model_dump()
        )
        return self.repository.create(leave)
    
    def get_leaves_by_technician(self, technician_id: str) -> List[LeaveResponse]:
        return self.repository.get_by_technician_id(technician_id)
```

**Repository** (`modules/leaves/repository.py`):

```python
from typing import List, Optional, Dict
from shared.repository import RepositoryInterface
from modules.leaves.schemas import LeaveResponse

class LeaveRepository(RepositoryInterface[LeaveResponse]):
    """
    Data access layer for leave records.
    
    MANDATORY: Implements RepositoryInterface[LeaveResponse]
    """
    
    def __init__(self):
        self._store: Dict[str, LeaveResponse] = {}
        self._seed_data()
    
    def get_all(self) -> List[LeaveResponse]:
        return list(self._store.values())
    
    def create(self, leave: LeaveResponse) -> LeaveResponse:
        self._store[leave.id] = leave
        return leave
    
    def get_by_technician_id(self, technician_id: str) -> List[LeaveResponse]:
        return [l for l in self._store.values() if l.technicianId == technician_id]
    
    def _seed_data(self):
        # Pre-seed 15+ leave records
        pass
```

**Router** (`modules/leaves/router.py`):

```python
from fastapi import APIRouter, Depends, status
from typing import List
from modules.leaves.interfaces import LeaveServiceInterface
from modules.leaves.schemas import LeaveResponse, LeaveCreate
from core.dependencies import get_leave_service

router = APIRouter(prefix="/leaves", tags=["leaves"])

@router.get("", response_model=List[LeaveResponse])
def get_leaves(
    service: LeaveServiceInterface = Depends(get_leave_service)
):
    return service.get_all_leaves()

@router.post("", response_model=LeaveResponse, status_code=status.HTTP_201_CREATED)
def create_leave(
    leave_data: LeaveCreate,
    service: LeaveServiceInterface = Depends(get_leave_service)
):
    return service.create_leave(leave_data)
```

**Schemas** (`modules/leaves/schemas.py`):

```python
from pydantic import BaseModel, Field
from typing import Optional

class LeaveCreate(BaseModel):
    technicianId: str
    type: str = Field(..., description="One of: Leave, Training, Blocked")
    startDate: str = Field(..., description="ISO 8601 format YYYY-MM-DD")
    endDate: str = Field(..., description="ISO 8601 format YYYY-MM-DD")
    notes: Optional[str] = None

class LeaveResponse(BaseModel):
    id: str = Field(..., description="UUID string")
    technicianId: str
    type: str
    startDate: str
    endDate: str
    notes: Optional[str] = None
```

---

### 5. Skills Module

**Purpose**: Provide the list of available skills for technicians and jobs.

**Service Interface** (`modules/skills/interfaces.py`):

```python
from abc import ABC, abstractmethod
from typing import List

class SkillServiceInterface(ABC):
    """Abstract interface for skill service operations."""
    
    @abstractmethod
    def get_all_skills(self) -> List[str]:
        """Retrieve all available skill names."""
        pass
```

**Service Implementation** (`modules/skills/service.py`):

```python
from typing import List
from modules.skills.interfaces import SkillServiceInterface
from modules.skills.repository import SkillRepository

class SkillService(SkillServiceInterface):
    """Concrete implementation of skill service."""
    
    def __init__(self, repository: SkillRepository):
        self.repository = repository
    
    def get_all_skills(self) -> List[str]:
        return self.repository.get_all()
```

**Repository** (`modules/skills/repository.py`):

```python
from typing import List
from shared.repository import RepositoryInterface

class SkillRepository(RepositoryInterface[str]):
    """
    Data access layer for skills.
    
    MANDATORY: Implements RepositoryInterface[str]
    Note: Skills are simple strings, so T=str
    """
    
    def __init__(self):
        self._skills: List[str] = [
            "Solar O&M",
            "Inverter Maintenance",
            "Electrical L2",
            "Wind Turbine",
            "HV Switching",
            "SCADA",
            "Civil Works"
        ]
    
    def get_all(self) -> List[str]:
        return self._skills.copy()
```

**Router** (`modules/skills/router.py`):

```python
from fastapi import APIRouter, Depends
from typing import List
from modules.skills.interfaces import SkillServiceInterface
from core.dependencies import get_skill_service

router = APIRouter(prefix="/skills", tags=["skills"])

@router.get("", response_model=List[str])
def get_skills(
    service: SkillServiceInterface = Depends(get_skill_service)
):
    return service.get_all_skills()
```

---

### 6. BFF (Backend-for-Frontend) Module

**Purpose**: Aggregate data from multiple modules for efficient dashboard loading.

**Service Implementation** (`modules/bff/service.py`):

```python
from modules.bff.schemas import DashboardResponse
from modules.technicians.interfaces import TechnicianServiceInterface
from modules.jobs.interfaces import JobServiceInterface
from modules.assignments.interfaces import AssignmentServiceInterface
from modules.leaves.interfaces import LeaveServiceInterface

class BFFService:
    """
    Backend-for-Frontend aggregation service.
    No business logic - only data aggregation.
    No interface needed (not consumed by other modules).
    """
    
    def __init__(
        self,
        technician_service: TechnicianServiceInterface,
        job_service: JobServiceInterface,
        assignment_service: AssignmentServiceInterface,
        leave_service: LeaveServiceInterface
    ):
        self.technician_service = technician_service
        self.job_service = job_service
        self.assignment_service = assignment_service
        self.leave_service = leave_service
    
    def get_dashboard_data(self) -> DashboardResponse:
        """Aggregate all data for dashboard view."""
        return DashboardResponse(
            technicians=self.technician_service.get_all_technicians(),
            jobs=self.job_service.get_all_jobs(),
            assignments=self.assignment_service.get_all_assignments(),
            leaves=self.leave_service.get_all_leaves()
        )
```

**Router** (`modules/bff/router.py`):

```python
from fastapi import APIRouter, Depends
from modules.bff.service import BFFService
from modules.bff.schemas import DashboardResponse
from core.dependencies import get_bff_service

router = APIRouter(prefix="/bff", tags=["bff"])

@router.get("/dashboard", response_model=DashboardResponse)
def get_dashboard(
    service: BFFService = Depends(get_bff_service)
):
    return service.get_dashboard_data()
```

**Schemas** (`modules/bff/schemas.py`):

```python
from pydantic import BaseModel
from typing import List
from modules.technicians.schemas import TechnicianResponse
from modules.jobs.schemas import JobResponse
from modules.assignments.schemas import AssignmentResponse
from modules.leaves.schemas import LeaveResponse

class DashboardResponse(BaseModel):
    technicians: List[TechnicianResponse]
    jobs: List[JobResponse]
    assignments: List[AssignmentResponse]
    leaves: List[LeaveResponse]
```



## Data Models

### Entity Relationships

```mermaid
erDiagram
    TECHNICIAN ||--o{ ASSIGNMENT : "assigned to"
    JOB ||--o{ ASSIGNMENT : "has"
    TECHNICIAN ||--o{ LEAVE : "has"
    TECHNICIAN }o--o{ SKILL : "possesses"
    JOB }o--o{ SKILL : "requires"
    
    TECHNICIAN {
        string id PK
        string name
        string region
        string employmentType
        array skills
        string status
        string shiftStart
        string shiftEnd
    }
    
    JOB {
        string id PK
        string title
        string type
        string site
        array requiredSkills
        string startDate
        string endDate
        int effortDays
        string status
    }
    
    ASSIGNMENT {
        string id PK
        string jobId FK
        string technicianId FK
        string startDate
        string endDate
    }
    
    LEAVE {
        string id PK
        string technicianId FK
        string type
        string startDate
        string endDate
        string notes
    }
    
    SKILL {
        string name PK
    }
```

### Data Validation Rules

**Technician:**
- `id`: UUID string (generated by service layer)
- `employmentType`: Free text (e.g., "Full-time", "Contractor")
- `status`: Free text (e.g., "Active", "Inactive")
- `skills`: Array of strings from predefined skill list
- `shiftStart`, `shiftEnd`: 24-hour format "HH:MM"

**Job:**
- `id`: UUID string (generated by service layer)
- `type`: Enum ["Maintenance", "Inspection", "Repair"]
- `status`: Enum ["Assigned", "Unassigned"]
- `requiredSkills`: Array of strings from predefined skill list
- `startDate`, `endDate`: ISO 8601 "YYYY-MM-DD"
- `effortDays`: Positive integer

**Assignment:**
- `id`: UUID string (generated by service layer)
- `jobId`, `technicianId`: Must reference existing entities
- `startDate`, `endDate`: ISO 8601 "YYYY-MM-DD"
- Business rules enforced by AssignmentValidator

**Leave:**
- `id`: UUID string (generated by service layer)
- `type`: Enum ["Leave", "Training", "Blocked"]
- `technicianId`: Must reference existing technician
- `startDate`, `endDate`: ISO 8601 "YYYY-MM-DD"
- `notes`: Optional string

### DTO vs Domain Model Strategy

**Current Design (Phase 1):**
- Pydantic models serve as both DTOs and domain models
- Service layer accepts and returns Pydantic models
- Simplifies initial implementation

**Future Enhancement (Phase 2):**
- Introduce separate domain models for business logic
- Router layer converts between DTOs and domain models
- Service layer operates on domain models only
- Enables API schema evolution without affecting business logic



## Dependency Injection Design

### Centralized DI Configuration

All dependency wiring is centralized in `core/dependencies.py` to:
1. Enforce interface-based dependencies
2. Enable easy testing with mock implementations
3. Prevent circular dependencies
4. Support future configuration-based service selection
5. **Ensure instance safety for concurrent requests**

### DI Instance Safety (CRITICAL)

**PROBLEM**: FastAPI dependency injection MAY create multiple service instances within the same request due to dependency graph resolution.

**REQUIREMENTS**:
1. All services MUST be **stateless**
2. All services MUST be **idempotent**
3. All services MUST be **free of mutable shared state**

**RULES**:
- Services MUST NOT rely on instance-level mutable state
- Services MUST behave consistently even if instantiated multiple times per request
- Repositories MAY hold state (in-memory store) as singletons
- Services MUST only orchestrate logic, not maintain state

**Example of UNSAFE Service** (❌ PROHIBITED):
```python
class UnsafeAssignmentService:
    def __init__(self, repository):
        self.repository = repository
        self.request_counter = 0  # ❌ MUTABLE INSTANCE STATE
    
    def create_assignment(self, data):
        self.request_counter += 1  # ❌ STATEFUL OPERATION
        # If multiple instances created, counter is inconsistent
        return self.repository.create(...)
```

**Example of SAFE Service** (✅ CORRECT):
```python
class SafeAssignmentService:
    def __init__(
        self,
        repository: AssignmentRepository,
        validator: AssignmentValidator,
        technician_service: TechnicianServiceInterface,
        job_service: JobServiceInterface,
        leave_service: LeaveServiceInterface
    ):
        # ✅ All dependencies are immutable references
        self.repository = repository
        self.validator = validator
        self.technician_service = technician_service
        self.job_service = job_service
        self.leave_service = leave_service
        # ✅ NO mutable instance state
    
    def create_assignment(self, data):
        # ✅ All state is local to this method call
        # ✅ No instance variables modified
        # ✅ Idempotent: same inputs always produce same outputs
        technician = self.technician_service.get_technician_by_id(data.technicianId)
        job = self.job_service.get_job_by_id(data.jobId)
        validation_result = self.validator.validate_assignment(...)
        
        if not validation_result.is_valid:
            raise HTTPException(...)
        
        assignment_id = str(uuid.uuid4())  # ✅ Local variable
        assignment = AssignmentResponse(id=assignment_id, **data.model_dump())
        return self.repository.create(assignment)
```

**Validator Instance Safety**:
```python
class AssignmentValidator:
    """
    Pure, stateless validator.
    
    INSTANCE SAFETY:
    - No instance variables (except constants)
    - All methods are pure functions
    - Safe to instantiate multiple times
    - Safe to share across requests
    """
    
    def validate_assignment(self, technician, job, assignment_data, existing_assignments, leaves):
        # ✅ All inputs passed as parameters
        # ✅ No instance state accessed or modified
        # ✅ Pure function: same inputs → same outputs
        if not self._has_required_skills(technician, job):
            return ValidationResult(is_valid=False, ...)
        # ...
        return ValidationResult(is_valid=True)
```

**Repository Instance Safety**:
```python
class TechnicianRepository(RepositoryInterface[TechnicianResponse]):
    """
    Repository with mutable state (in-memory store).
    
    INSTANCE SAFETY:
    - Singleton pattern (shared across requests)
    - Mutable state is ALLOWED for repositories
    - Thread-safe for read operations
    - Write operations should be atomic
    """
    
    def __init__(self):
        self._store: Dict[str, TechnicianResponse] = {}  # ✅ Mutable state OK for repos
        self._seed_data()
    
    def get_all(self) -> List[TechnicianResponse]:
        # ✅ Read operation, thread-safe
        return list(self._store.values())
    
    def create(self, entity: TechnicianResponse) -> TechnicianResponse:
        # ✅ Write operation, atomic in Python dict
        self._store[entity.id] = entity
        return entity
```

### DI Instance Safety Validation

**Checklist for Service Implementation**:
- [ ] No mutable instance variables (except injected dependencies)
- [ ] No counters, caches, or session state
- [ ] All method parameters are explicit (no hidden state)
- [ ] Methods are pure or have explicit side effects (repository calls)
- [ ] Constructor only assigns dependencies, no I/O or computation

**Validation at Code Review**:
```python
# ✅ SAFE: Only immutable dependencies
def __init__(self, repository: Repository, service: ServiceInterface):
    self.repository = repository
    self.service = service

# ❌ UNSAFE: Mutable instance state
def __init__(self, repository: Repository):
    self.repository = repository
    self.cache = {}  # ❌ Mutable state

# ❌ UNSAFE: Stateful operation
def process(self, data):
    self.last_processed = data  # ❌ Modifying instance state
    return self.repository.create(data)

# ✅ SAFE: Stateless operation
def process(self, data):
    result = self.repository.create(data)  # ✅ Only local variables
    return result
```

**Implementation** (`core/dependencies.py`):

```python
from functools import lru_cache
from typing import Annotated
from fastapi import Depends

# Repository instances (singleton - shared in-memory store)
from shared.repository import RepositoryInterface
from modules.technicians.repository import TechnicianRepository
from modules.jobs.repository import JobRepository
from modules.assignments.repository import AssignmentRepository
from modules.leaves.repository import LeaveRepository
from modules.skills.repository import SkillRepository

# Service interfaces
from modules.technicians.interfaces import TechnicianServiceInterface
from modules.jobs.interfaces import JobServiceInterface
from modules.assignments.interfaces import AssignmentServiceInterface
from modules.leaves.interfaces import LeaveServiceInterface
from modules.skills.interfaces import SkillServiceInterface

# Service implementations
from modules.technicians.service import TechnicianService
from modules.jobs.service import JobService
from modules.assignments.service import AssignmentService
from modules.leaves.service import LeaveService
from modules.skills.service import SkillService
from modules.bff.service import BFFService

# Validator
from modules.assignments.validator import AssignmentValidator

# ============================================================================
# Repository Providers (Singleton - shared data store)
# ============================================================================
# INSTANCE SAFETY: Repositories are singletons and MAY hold mutable state.
# This is acceptable because repositories manage the data store.
# ============================================================================

@lru_cache
def get_technician_repository() -> TechnicianRepository:
    """
    Singleton repository instance.
    
    INSTANCE SAFETY: Shared across all requests.
    Repository MAY hold mutable state (in-memory store).
    """
    return TechnicianRepository()

@lru_cache
def get_job_repository() -> JobRepository:
    """
    Singleton repository instance.
    
    INSTANCE SAFETY: Shared across all requests.
    Repository MAY hold mutable state (in-memory store).
    """
    return JobRepository()

@lru_cache
def get_assignment_repository() -> AssignmentRepository:
    """
    Singleton repository instance.
    
    INSTANCE SAFETY: Shared across all requests.
    Repository MAY hold mutable state (in-memory store).
    """
    return AssignmentRepository()

@lru_cache
def get_leave_repository() -> LeaveRepository:
    """
    Singleton repository instance.
    
    INSTANCE SAFETY: Shared across all requests.
    Repository MAY hold mutable state (in-memory store).
    """
    return LeaveRepository()

@lru_cache
def get_skill_repository() -> SkillRepository:
    """
    Singleton repository instance.
    
    INSTANCE SAFETY: Shared across all requests.
    Repository MAY hold mutable state (in-memory store).
    """
    return SkillRepository()

# ============================================================================
# Service Providers (Request-scoped - new instance per request)
# ============================================================================
# INSTANCE SAFETY: Services are request-scoped and MUST be stateless.
# FastAPI MAY create multiple instances per request due to dependency graph.
# Services MUST NOT rely on instance-level mutable state.
# ============================================================================

def get_technician_service(
    repository: Annotated[TechnicianRepository, Depends(get_technician_repository)]
) -> TechnicianServiceInterface:
    """
    Request-scoped service instance.
    
    INSTANCE SAFETY:
    - New instance created per request (or multiple times per request)
    - Service MUST be stateless
    - Service MUST NOT modify instance variables
    """
    return TechnicianService(repository=repository)

def get_job_service(
    repository: Annotated[JobRepository, Depends(get_job_repository)]
) -> JobServiceInterface:
    """
    Request-scoped service instance.
    
    INSTANCE SAFETY:
    - New instance created per request (or multiple times per request)
    - Service MUST be stateless
    - Service MUST NOT modify instance variables
    """
    return JobService(repository=repository)

def get_leave_service(
    repository: Annotated[LeaveRepository, Depends(get_leave_repository)]
) -> LeaveServiceInterface:
    """
    Request-scoped service instance.
    
    INSTANCE SAFETY:
    - New instance created per request (or multiple times per request)
    - Service MUST be stateless
    - Service MUST NOT modify instance variables
    """
    return LeaveService(repository=repository)

def get_skill_service(
    repository: Annotated[SkillRepository, Depends(get_skill_repository)]
) -> SkillServiceInterface:
    """
    Request-scoped service instance.
    
    INSTANCE SAFETY:
    - New instance created per request (or multiple times per request)
    - Service MUST be stateless
    - Service MUST NOT modify instance variables
    """
    return SkillService(repository=repository)

def get_assignment_service(
    repository: Annotated[AssignmentRepository, Depends(get_assignment_repository)],
    technician_service: Annotated[TechnicianServiceInterface, Depends(get_technician_service)],
    job_service: Annotated[JobServiceInterface, Depends(get_job_service)],
    leave_service: Annotated[LeaveServiceInterface, Depends(get_leave_service)]
) -> AssignmentServiceInterface:
    """
    Request-scoped service instance with cross-module dependencies.
    
    INSTANCE SAFETY:
    - New instance created per request (or multiple times per request)
    - Service MUST be stateless
    - Service MUST NOT modify instance variables
    - Depends on service INTERFACES, not concrete implementations
    
    CRITICAL: FastAPI MAY create multiple instances of this service
    within the same request due to dependency graph resolution.
    The service MUST behave consistently regardless of instantiation count.
    """
    validator = AssignmentValidator()  # Stateless validator, safe to create per call
    return AssignmentService(
        repository=repository,
        validator=validator,
        technician_service=technician_service,
        job_service=job_service,
        leave_service=leave_service
    )

def get_bff_service(
    technician_service: Annotated[TechnicianServiceInterface, Depends(get_technician_service)],
    job_service: Annotated[JobServiceInterface, Depends(get_job_service)],
    assignment_service: Annotated[AssignmentServiceInterface, Depends(get_assignment_service)],
    leave_service: Annotated[LeaveServiceInterface, Depends(get_leave_service)]
) -> BFFService:
    """
    Request-scoped BFF service with aggregation dependencies.
    
    INSTANCE SAFETY:
    - New instance created per request (or multiple times per request)
    - Service MUST be stateless
    - Service MUST NOT modify instance variables
    """
    return BFFService(
        technician_service=technician_service,
        job_service=job_service,
        assignment_service=assignment_service,
        leave_service=leave_service
    )
```

### Dependency Injection Flow

```mermaid
sequenceDiagram
    participant Client
    participant Router
    participant DI as Dependency Injection
    participant ServiceInterface
    participant ServiceImpl as Service Implementation
    participant Repository
    participant Store as In-Memory Store
    
    Client->>Router: HTTP Request
    Router->>DI: Depends(get_service)
    DI->>DI: get_repository() [singleton]
    DI->>ServiceImpl: Create instance [request-scoped]
    DI->>Router: Return ServiceInterface
    Router->>ServiceInterface: Call method
    ServiceInterface->>ServiceImpl: Delegate to implementation
    ServiceImpl->>Repository: Data access
    Repository->>Store: Read/Write
    Store-->>Repository: Data
    Repository-->>ServiceImpl: Result
    ServiceImpl-->>ServiceInterface: Result
    ServiceInterface-->>Router: Result
    Router-->>Client: HTTP Response
```

### Key Design Decisions

1. **Repositories are Singletons**: Shared in-memory store across all requests
2. **Services are Request-Scoped**: New instance per request for thread safety
3. **Validators are Stateless**: Created per request, no shared state
4. **Interface Returns**: All provider functions return interface types, not concrete types
5. **Constructor Injection**: Services receive dependencies via constructor, not as method parameters

### Testing Strategy with DI

**Unit Testing:**
```python
# Mock dependencies for isolated testing
def test_assignment_service():
    mock_technician_service = Mock(spec=TechnicianServiceInterface)
    mock_job_service = Mock(spec=JobServiceInterface)
    mock_leave_service = Mock(spec=LeaveServiceInterface)
    mock_repository = Mock(spec=AssignmentRepository)
    validator = AssignmentValidator()
    
    service = AssignmentService(
        repository=mock_repository,
        validator=validator,
        technician_service=mock_technician_service,
        job_service=mock_job_service,
        leave_service=mock_leave_service
    )
    
    # Test service logic with mocked dependencies
```

**Integration Testing:**
```python
# Override dependencies in FastAPI test client
def get_test_technician_service():
    return TechnicianService(repository=test_repository)

app.dependency_overrides[get_technician_service] = get_test_technician_service
```



## Circular Dependency Prevention

### Dependency Graph (DAG)

The architecture enforces a directed acyclic graph (DAG) of dependencies:

```mermaid
graph TD
    subgraph "Layer 1: Routers"
        TR[Technicians Router]
        JR[Jobs Router]
        AR[Assignments Router]
        LR[Leaves Router]
        SR[Skills Router]
        BR[BFF Router]
    end
    
    subgraph "Layer 2: Service Interfaces"
        TSI[TechnicianServiceInterface]
        JSI[JobServiceInterface]
        ASI[AssignmentServiceInterface]
        LSI[LeaveServiceInterface]
        SSI[SkillServiceInterface]
    end
    
    subgraph "Layer 3: Service Implementations"
        TS[TechnicianService]
        JS[JobService]
        AS[AssignmentService]
        LS[LeaveService]
        SS[SkillService]
        BS[BFFService]
    end
    
    subgraph "Layer 4: Repositories"
        TRepo[TechnicianRepository]
        JRepo[JobRepository]
        ARepo[AssignmentRepository]
        LRepo[LeaveRepository]
        SRepo[SkillRepository]
    end
    
    subgraph "Layer 5: Data Store"
        Store[(In-Memory Store)]
    end
    
    TR --> TSI
    JR --> JSI
    AR --> ASI
    LR --> LSI
    SR --> SSI
    BR --> TSI
    BR --> JSI
    BR --> ASI
    BR --> LSI
    
    TSI --> TS
    JSI --> JS
    ASI --> AS
    LSI --> LS
    SSI --> SS
    
    AS --> TSI
    AS --> JSI
    AS --> LSI
    BS --> TSI
    BS --> JSI
    BS --> ASI
    BS --> LSI
    
    TS --> TRepo
    JS --> JRepo
    AS --> ARepo
    LS --> LRepo
    SS --> SRepo
    
    TRepo --> Store
    JRepo --> Store
    ARepo --> Store
    LRepo --> Store
    SRepo --> Store
    
    style Store fill:#e1f5ff
    style TSI fill:#fff4e1
    style JSI fill:#fff4e1
    style ASI fill:#fff4e1
    style LSI fill:#fff4e1
    style SSI fill:#fff4e1
```

### Dependency Rules Enforcement

**Rule 1: One-Way Flow**
- Dependencies flow downward through layers
- No upward dependencies (repository → service, service → router)

**Rule 2: Interface-Based Cross-Module Dependencies**
- AssignmentService depends on TechnicianServiceInterface (not TechnicianService)
- BFFService depends on all service interfaces (not concrete implementations)

**Rule 3: No Module-to-Module Repository Access**
- AssignmentService does NOT access TechnicianRepository directly
- All cross-module data access goes through service interfaces

**Rule 4: Shared Module Independence**
- `/shared` contains only utilities and constants
- `/shared` has zero dependencies on business modules
- Business modules may depend on `/shared`

### Breaking Circular Dependencies

**Problem Scenario:**
```
Module A needs data from Module B
Module B needs data from Module A
→ Circular dependency!
```

**Solution 1: Interface Abstraction (Preferred)**
```python
# Module A depends on Module B's interface
from modules.b.interfaces import BServiceInterface

class AService:
    def __init__(self, b_service: BServiceInterface):
        self.b_service = b_service
```

**Solution 2: Event-Based Communication (Future Enhancement)**
```python
# Module A publishes event
event_bus.publish("entity_created", data)

# Module B subscribes to event
@event_bus.subscribe("entity_created")
def handle_entity_created(data):
    # React to event
    pass
```

**Solution 3: Orchestrator Pattern (Current Design)**
```python
# AssignmentService orchestrates multiple modules
# Other modules don't depend on AssignmentService
class AssignmentService:
    def __init__(
        self,
        technician_service: TechnicianServiceInterface,
        job_service: JobServiceInterface,
        leave_service: LeaveServiceInterface
    ):
        # Orchestrates without creating circular dependencies
        pass
```

### Validation at Startup

The application validates dependency graph integrity at startup:

```python
# main.py
from core.dependency_validator import validate_dependency_graph

@app.on_event("startup")
async def startup_event():
    """Validate architecture constraints on startup."""
    validate_dependency_graph()
    # Raises exception if circular dependencies detected
```



## Assignment Module Deep Dive

The Assignment module is the most complex module, serving as an orchestrator that coordinates multiple services while maintaining clean separation of concerns.

### Architecture Pattern: Orchestrator + Validator

```mermaid
graph TB
    Router[Assignment Router]
    Service[AssignmentService<br/>Orchestrator]
    Validator[AssignmentValidator<br/>Pure Logic]
    Repo[AssignmentRepository]
    
    TSI[TechnicianServiceInterface]
    JSI[JobServiceInterface]
    LSI[LeaveServiceInterface]
    
    Router -->|Depends| Service
    Service -->|Uses| Validator
    Service -->|Depends| TSI
    Service -->|Depends| JSI
    Service -->|Depends| LSI
    Service -->|Owns| Repo
    
    Validator -.->|No Dependencies| X[❌ No Data Access]
    
    style Service fill:#e3f2fd
    style Validator fill:#fff3e0
    style X fill:#ffebee
```

### AssignmentService Responsibilities

**Orchestration:**
1. Fetch data from multiple modules (technicians, jobs, leaves)
2. Coordinate validation through AssignmentValidator
3. Create assignment records via repository
4. Update job status after assignment creation/deletion
5. Handle error responses and HTTP status codes

**What it does NOT do:**
- ❌ Implement validation logic (delegated to validator)
- ❌ Access repositories of other modules (uses service interfaces)
- ❌ Contain business rules (pure orchestration)

### AssignmentValidator Responsibilities

**Pure Validation Logic:**
1. Check skill requirements
2. Detect overlapping assignments
3. Detect leave conflicts
4. Return structured validation results

**Characteristics:**
- **Stateless**: No instance variables, no mutable state
- **Pure**: Same inputs always produce same outputs
- **Isolated**: No data access, no external dependencies
- **Testable**: Easy to unit test with simple inputs

**Why Separate Validator?**
- Enables independent testing of business rules
- Allows reuse in different contexts (API, batch jobs, CLI)
- Simplifies service logic (orchestration vs. validation)
- Supports future rule engine integration

### Assignment Creation Flow

```mermaid
sequenceDiagram
    participant Client
    participant Router
    participant AssignmentService
    participant Validator
    participant TechnicianService
    participant JobService
    participant LeaveService
    participant AssignmentRepo
    
    Client->>Router: POST /assignments
    Router->>AssignmentService: create_assignment(data)
    
    AssignmentService->>TechnicianService: get_technician_by_id()
    TechnicianService-->>AssignmentService: Technician
    
    AssignmentService->>JobService: get_job_by_id()
    JobService-->>AssignmentService: Job
    
    AssignmentService->>AssignmentService: get_assignments_by_technician()
    AssignmentService->>LeaveService: get_leaves_by_technician()
    LeaveService-->>AssignmentService: Leaves
    
    AssignmentService->>Validator: validate_assignment(...)
    Validator->>Validator: Check skills
    Validator->>Validator: Check overlaps
    Validator->>Validator: Check leave conflicts
    Validator-->>AssignmentService: ValidationResult
    
    alt Validation Failed
        AssignmentService-->>Router: HTTPException
        Router-->>Client: 400/409 Error
    else Validation Passed
        AssignmentService->>AssignmentRepo: create(assignment)
        AssignmentRepo-->>AssignmentService: Created Assignment
        
        AssignmentService->>JobService: update_job_status("Assigned")
        JobService-->>AssignmentService: Updated Job
        
        AssignmentService-->>Router: Assignment
        Router-->>Client: 201 Created
    end
```

### Assignment Deletion Flow

```mermaid
sequenceDiagram
    participant Client
    participant Router
    participant AssignmentService
    participant AssignmentRepo
    participant JobService
    
    Client->>Router: DELETE /assignments/{id}
    Router->>AssignmentService: delete_assignment(id)
    
    AssignmentService->>AssignmentRepo: get_by_id(id)
    AssignmentRepo-->>AssignmentService: Assignment
    
    alt Assignment Not Found
        AssignmentService-->>Router: False
        Router-->>Client: 404 Not Found
    else Assignment Found
        AssignmentService->>AssignmentRepo: delete(id)
        AssignmentRepo-->>AssignmentService: Success
        
        AssignmentService->>AssignmentService: get_assignments_by_job(jobId)
        
        alt No Remaining Assignments
            AssignmentService->>JobService: update_job_status("Unassigned")
        else Has Remaining Assignments
            Note over AssignmentService: Keep status "Assigned"
        end
        
        AssignmentService-->>Router: True
        Router-->>Client: 204 No Content
    end
```

### Validation Logic Details

**Skill Validation:**
```python
def _has_required_skills(technician, job) -> bool:
    # Technician must have at least ONE skill from job's required skills
    technician_skills = set(technician.skills)
    required_skills = set(job.requiredSkills)
    return bool(technician_skills & required_skills)  # Set intersection
```

**Overlap Detection:**
```python
def _has_overlapping_assignment(assignment_data, existing_assignments) -> bool:
    # Two date ranges overlap when: startA <= endB AND endA >= startB
    new_start = datetime.fromisoformat(assignment_data.startDate)
    new_end = datetime.fromisoformat(assignment_data.endDate)
    
    for existing in existing_assignments:
        existing_start = datetime.fromisoformat(existing.startDate)
        existing_end = datetime.fromisoformat(existing.endDate)
        
        if new_start <= existing_end and new_end >= existing_start:
            return True  # Overlap detected
    
    return False
```

**Leave Conflict Detection:**
```python
def _has_leave_conflict(assignment_data, leaves) -> bool:
    # Same overlap logic as assignments
    assignment_start = datetime.fromisoformat(assignment_data.startDate)
    assignment_end = datetime.fromisoformat(assignment_data.endDate)
    
    for leave in leaves:
        leave_start = datetime.fromisoformat(leave.startDate)
        leave_end = datetime.fromisoformat(leave.endDate)
        
        if assignment_start <= leave_end and assignment_end >= leave_start:
            return True  # Conflict detected
    
    return False
```

### Error Handling Strategy

| Validation Failure | HTTP Status | Error Message |
|-------------------|-------------|---------------|
| Technician not found | 404 | "Technician not found" |
| Job not found | 404 | "Job not found" |
| Missing required skills | 400 | "Technician does not have required skills" |
| Overlapping assignment | 409 | "Technician has overlapping assignment" |
| Leave conflict | 409 | "Technician is on leave during this period" |



## Repository Contract Standardization

**CRITICAL REQUIREMENT**: All repositories MUST strictly implement a common repository interface to ensure contract-driven design and enable future database replacement without affecting the service layer.

### Standard Repository Interface (MANDATORY)

**Location**: `shared/repository.py`

```python
from abc import ABC, abstractmethod
from typing import List, Optional, TypeVar, Generic

T = TypeVar('T')

class RepositoryInterface(ABC, Generic[T]):
    """
    Standard repository contract for all data access layers.
    
    MANDATORY: All repository implementations MUST inherit from this interface.
    This ensures:
    1. Contract-driven design
    2. Future database replacement without service layer changes
    3. Consistent data access patterns across all modules
    
    RULE: No repository may exist without implementing this interface.
    """
    
    @abstractmethod
    def get_all(self) -> List[T]:
        """Retrieve all entities."""
        pass
    
    @abstractmethod
    def get_by_id(self, entity_id: str) -> Optional[T]:
        """Retrieve entity by ID. Returns None if not found."""
        pass
    
    @abstractmethod
    def create(self, entity: T) -> T:
        """
        Create a new entity. ID must be pre-generated by service layer.
        
        TRANSACTION SAFETY: This operation must be atomic.
        In future database implementation, this will be wrapped in a transaction.
        """
        pass
    
    @abstractmethod
    def update(self, entity_id: str, entity: T) -> Optional[T]:
        """
        Update existing entity. Returns None if not found.
        
        TRANSACTION SAFETY: This operation must be atomic.
        In future database implementation, this will be wrapped in a transaction.
        """
        pass
    
    @abstractmethod
    def delete(self, entity_id: str) -> bool:
        """
        Delete entity. Returns True if deleted, False if not found.
        
        TRANSACTION SAFETY: This operation must be atomic.
        In future database implementation, this will be wrapped in a transaction.
        """
        pass
```

### Repository Implementation Pattern (ENFORCED)

**RULE**: All repositories MUST implement `RepositoryInterface[T]` where T is the entity type.

```python
from typing import Dict, List, Optional
from shared.repository import RepositoryInterface
from modules.example.schemas import ExampleResponse

class ExampleRepository(RepositoryInterface[ExampleResponse]):
    """
    Standard repository implementation with in-memory store.
    
    MANDATORY: Implements RepositoryInterface[ExampleResponse]
    
    INSTANCE SAFETY:
    - Repository instances MAY be shared across requests (singleton pattern)
    - Repository MAY maintain mutable state (in-memory store)
    - Repository operations MUST be thread-safe for concurrent access
    """
    
    def __init__(self):
        self._store: Dict[str, ExampleResponse] = {}
        self._seed_data()
    
    def get_all(self) -> List[ExampleResponse]:
        """Implements RepositoryInterface.get_all()"""
        return list(self._store.values())
    
    def get_by_id(self, entity_id: str) -> Optional[ExampleResponse]:
        """Implements RepositoryInterface.get_by_id()"""
        return self._store.get(entity_id)
    
    def create(self, entity: ExampleResponse) -> ExampleResponse:
        """
        Implements RepositoryInterface.create()
        
        TRANSACTION SAFETY: Atomic operation in current in-memory implementation.
        Future database implementation will use DB transactions.
        """
        self._store[entity.id] = entity
        return entity
    
    def update(self, entity_id: str, entity: ExampleResponse) -> Optional[ExampleResponse]:
        """
        Implements RepositoryInterface.update()
        
        TRANSACTION SAFETY: Atomic operation in current in-memory implementation.
        Future database implementation will use DB transactions.
        """
        if entity_id in self._store:
            self._store[entity_id] = entity
            return entity
        return None
    
    def delete(self, entity_id: str) -> bool:
        """
        Implements RepositoryInterface.delete()
        
        TRANSACTION SAFETY: Atomic operation in current in-memory implementation.
        Future database implementation will use DB transactions.
        """
        if entity_id in self._store:
            del self._store[entity_id]
            return True
        return False
    
    def _seed_data(self):
        """Pre-populate store with test data."""
        # Seed implementation
        pass
```

### Repository Interface Enforcement

**Validation at Startup:**

```python
# core/validation.py
from shared.repository import RepositoryInterface
import inspect

def validate_repository_contracts():
    """
    Validate that all repository classes implement RepositoryInterface.
    
    This function should be called at application startup to ensure
    architectural compliance.
    """
    # Import all repository classes
    from modules.technicians.repository import TechnicianRepository
    from modules.jobs.repository import JobRepository
    from modules.assignments.repository import AssignmentRepository
    from modules.leaves.repository import LeaveRepository
    from modules.skills.repository import SkillRepository
    
    repositories = [
        TechnicianRepository,
        JobRepository,
        AssignmentRepository,
        LeaveRepository,
        SkillRepository
    ]
    
    for repo_class in repositories:
        if not issubclass(repo_class, RepositoryInterface):
            raise TypeError(
                f"{repo_class.__name__} must implement RepositoryInterface"
            )
    
    print("✓ All repositories implement RepositoryInterface")
```

**Usage in main.py:**

```python
from core.validation import validate_repository_contracts

@app.on_event("startup")
async def startup_event():
    """Validate architecture constraints on startup."""
    validate_repository_contracts()
```

### Repository Responsibilities

**What Repositories DO:**
- ✅ Manage in-memory data store (dictionaries/lists)
- ✅ Provide CRUD operations via standard interface methods
- ✅ Handle data persistence (currently in-memory, future: database)
- ✅ Pre-seed data on initialization
- ✅ Implement supplementary query methods (e.g., `get_by_technician_id`)

**What Repositories DO NOT DO:**
- ❌ Contain business logic
- ❌ Validate business rules
- ❌ Generate entity IDs (service layer responsibility)
- ❌ Transform data formats (return Pydantic models as-is)
- ❌ Access other repositories
- ❌ **Expose business-specific update methods (e.g., `update_status()`)**
- ❌ **Bypass standard interface methods**

### Repository Contract Compliance Rules

**MANDATORY RULE 1: Standard Interface Methods Only**
- Repositories MUST implement the 5 standard methods from `RepositoryInterface[T]`:
  - `get_all()`
  - `get_by_id(id)`
  - `create(entity)`
  - `update(entity_id, entity)` ← **Use this, NOT custom update methods**
  - `delete(id)`

**MANDATORY RULE 2: Business Logic in Service Layer**
- Business-specific operations (like status updates) MUST be in service layer
- Example: `JobService.update_job_status()` uses `repository.update()`, NOT `repository.update_status()`

**MANDATORY RULE 3: Custom Methods Are Supplementary**
- Custom query methods (like `get_by_technician_id()`) are ALLOWED
- Custom methods MUST NOT replace or bypass standard interface methods
- Custom methods MUST be read-only queries or domain-specific filters

**Example of CORRECT Pattern:**
```python
# Service Layer (Business Logic)
class JobService:
    def update_job_status(self, job_id: str, status: str) -> Optional[JobResponse]:
        """Business logic: Update job status."""
        job = self.repository.get_by_id(job_id)
        if not job:
            return None
        
        # Create updated entity
        updated_job = job.model_copy(update={"status": status})
        
        # Use standard repository method
        return self.repository.update(job_id, updated_job)

# Repository Layer (Data Access)
class JobRepository(RepositoryInterface[JobResponse]):
    def update(self, job_id: str, job: JobResponse) -> Optional[JobResponse]:
        """Standard update method - accepts full entity."""
        if job_id in self._store:
            self._store[job_id] = job
            return job
        return None
```

**Example of INCORRECT Pattern (PROHIBITED):**
```python
# ❌ BAD: Business logic in repository
class JobRepository:
    def update_status(self, job_id: str, status: str) -> Optional[JobResponse]:
        """❌ Business-specific method in repository - PROHIBITED"""
        job = self._store.get(job_id)
        if job:
            updated_job = job.model_copy(update={"status": status})
            self._store[job_id] = updated_job
            return updated_job
        return None

# ❌ BAD: Service bypasses standard interface
class JobService:
    def update_job_status(self, job_id: str, status: str):
        return self.repository.update_status(job_id, status)  # ❌ Uses custom method
```

### Custom Query Methods (ALLOWED)

Repositories may add domain-specific query methods beyond the standard contract:

```python
from shared.repository import RepositoryInterface
from modules.assignments.schemas import AssignmentResponse

class AssignmentRepository(RepositoryInterface[AssignmentResponse]):
    # Standard methods: get_all, get_by_id, create, update, delete (from interface)
    
    # ✅ ALLOWED: Supplementary query methods
    def get_by_technician_id(self, technician_id: str) -> List[AssignmentResponse]:
        """Get all assignments for a specific technician."""
        return [a for a in self._store.values() if a.technicianId == technician_id]
    
    def get_by_job_id(self, job_id: str) -> List[AssignmentResponse]:
        """Get all assignments for a specific job."""
        return [a for a in self._store.values() if a.jobId == job_id]
```

**Custom Method Rules:**
- ✅ Read-only queries are ALLOWED
- ✅ Domain-specific filters are ALLOWED
- ❌ Business logic operations are PROHIBITED
- ❌ Methods that bypass standard interface are PROHIBITED

### In-Memory Store Design

**Current Implementation:**
- Python dictionaries: `Dict[str, EntityModel]`
- Key: Entity ID (UUID string)
- Value: Pydantic model instance

**Characteristics:**
- Singleton per repository (shared across requests)
- Thread-safe for read operations
- Not thread-safe for write operations (acceptable for prototype)
- Data lost on application restart

**Future Database Migration:**
```python
# Current: In-memory
from shared.repository import RepositoryInterface

class TechnicianRepository(RepositoryInterface[TechnicianResponse]):
    def __init__(self):
        self._store: Dict[str, TechnicianResponse] = {}

# Future: Database (example with SQLAlchemy)
from sqlalchemy.orm import Session
from shared.repository import RepositoryInterface

class TechnicianRepository(RepositoryInterface[TechnicianResponse]):
    def __init__(self, db: Session):
        self.db = db
    
    def get_all(self) -> List[TechnicianResponse]:
        technicians = self.db.query(TechnicianModel).all()
        return [TechnicianResponse.from_orm(t) for t in technicians]
```

**Migration Strategy:**
1. Repository interface remains unchanged
2. Swap in-memory implementation with database implementation
3. Service layer requires no changes (depends on repository interface)
4. Update dependency injection to provide database session



## Transaction Boundary Enforcement

**CRITICAL REQUIREMENT**: The service layer MUST act as a transaction boundary to ensure data consistency across multi-step operations.

### Transaction Boundary Principles

1. **Service Layer as Transaction Boundary**: All multi-step operations MUST be handled atomically at the service layer
2. **All-or-Nothing Semantics**: Either ALL operations succeed OR NONE should be considered applied
3. **Future Database Readiness**: Design MUST support future database transactions (e.g., PostgreSQL)

### Current Implementation (In-Memory Store)

**Limitation**: In-memory store does not support true transactions.

**Mitigation Strategy**:
- Structure service methods to minimize failure points
- Design for idempotency where possible
- Document transaction boundaries for future database implementation

### Transaction Boundary Examples

#### Example 1: Assignment Creation (Multi-Step Operation)

**Operations**:
1. Create assignment record
2. Update job status to "Assigned"

**Transaction Boundary**: `AssignmentService.create_assignment()`

**Current Implementation** (In-Memory):
```python
class AssignmentService(AssignmentServiceInterface):
    def create_assignment(self, assignment_data: AssignmentCreate) -> AssignmentResponse:
        # Validation (read-only, no state changes)
        technician = self.technician_service.get_technician_by_id(assignment_data.technicianId)
        job = self.job_service.get_job_by_id(assignment_data.jobId)
        validation_result = self.validator.validate_assignment(...)
        
        if not validation_result.is_valid:
            raise HTTPException(...)  # No state changed yet
        
        # TRANSACTION BOUNDARY STARTS HERE
        # Step 1: Create assignment
        assignment_id = str(uuid.uuid4())
        assignment = AssignmentResponse(id=assignment_id, **assignment_data.model_dump())
        created_assignment = self.repository.create(assignment)
        
        # Step 2: Update job status
        self.job_service.update_job_status(assignment_data.jobId, "Assigned")
        # TRANSACTION BOUNDARY ENDS HERE
        
        return created_assignment
```

**Issue**: If `update_job_status` fails, assignment is already created (inconsistent state).

**Future Database Implementation** (PostgreSQL):
```python
from sqlalchemy.orm import Session

class AssignmentService(AssignmentServiceInterface):
    def __init__(
        self,
        repository: AssignmentRepository,
        validator: AssignmentValidator,
        technician_service: TechnicianServiceInterface,
        job_service: JobServiceInterface,
        leave_service: LeaveServiceInterface,
        db: Session  # Database session for transaction management
    ):
        self.repository = repository
        self.validator = validator
        self.technician_service = technician_service
        self.job_service = job_service
        self.leave_service = leave_service
        self.db = db
    
    def create_assignment(self, assignment_data: AssignmentCreate) -> AssignmentResponse:
        # Validation (read-only)
        technician = self.technician_service.get_technician_by_id(assignment_data.technicianId)
        job = self.job_service.get_job_by_id(assignment_data.jobId)
        validation_result = self.validator.validate_assignment(...)
        
        if not validation_result.is_valid:
            raise HTTPException(...)
        
        try:
            # TRANSACTION BOUNDARY: All operations within this try block
            # Step 1: Create assignment
            assignment_id = str(uuid.uuid4())
            assignment = AssignmentResponse(id=assignment_id, **assignment_data.model_dump())
            created_assignment = self.repository.create(assignment)
            
            # Step 2: Update job status
            self.job_service.update_job_status(assignment_data.jobId, "Assigned")
            
            # Commit transaction
            self.db.commit()
            
            return created_assignment
        except Exception as e:
            # Rollback on any error
            self.db.rollback()
            raise
```

#### Example 2: Assignment Deletion (Multi-Step Operation)

**Operations**:
1. Delete assignment record
2. Check remaining assignments for job
3. Update job status based on remaining assignments

**Transaction Boundary**: `AssignmentService.delete_assignment()`

**Current Implementation** (In-Memory):
```python
def delete_assignment(self, assignment_id: str) -> bool:
    assignment = self.repository.get_by_id(assignment_id)
    if not assignment:
        return False
    
    # TRANSACTION BOUNDARY STARTS HERE
    # Step 1: Delete assignment
    self.repository.delete(assignment_id)
    
    # Step 2: Check remaining assignments
    remaining_assignments = self.get_assignments_by_job(assignment.jobId)
    
    # Step 3: Update job status
    if len(remaining_assignments) == 0:
        self.job_service.update_job_status(assignment.jobId, "Unassigned")
    # TRANSACTION BOUNDARY ENDS HERE
    
    return True
```

**Future Database Implementation**:
```python
def delete_assignment(self, assignment_id: str) -> bool:
    assignment = self.repository.get_by_id(assignment_id)
    if not assignment:
        return False
    
    try:
        # TRANSACTION BOUNDARY
        self.repository.delete(assignment_id)
        remaining_assignments = self.get_assignments_by_job(assignment.jobId)
        
        if len(remaining_assignments) == 0:
            self.job_service.update_job_status(assignment.jobId, "Unassigned")
        
        self.db.commit()
        return True
    except Exception as e:
        self.db.rollback()
        raise
```

### Transaction Boundary Design Rules

**RULE 1: Service Methods Define Transaction Boundaries**
- Each public service method represents a potential transaction boundary
- Multi-step operations MUST be contained within a single service method

**RULE 2: Read-Only Operations Before State Changes**
- Perform all validation and data fetching BEFORE modifying state
- Minimize the window where state is inconsistent

**RULE 3: Idempotency Where Possible**
- Design operations to be safely retryable
- Example: Creating an assignment with the same ID twice should not cause errors

**RULE 4: Document Transaction Boundaries**
- Clearly mark transaction boundaries in code comments
- Document expected behavior on failure

**RULE 5: Prepare for Database Transactions**
- Structure code to easily add transaction management
- Avoid nested transactions (use service orchestration instead)

### Cross-Service Transaction Considerations

**Problem**: AssignmentService calls JobService.update_job_status()

**Current Design**: JobService is a separate service with its own repository.

**Transaction Challenge**: How to ensure atomicity across service boundaries?

**Solution 1: Shared Transaction Context (Recommended for Monolith)**
```python
# Both services share the same database session
assignment_service = AssignmentService(db=db_session, ...)
job_service = JobService(db=db_session, ...)

# Transaction managed at the outermost service layer
assignment_service.create_assignment(...)  # Commits at the end
```

**Solution 2: Saga Pattern (Recommended for Microservices)**
```python
# Each service manages its own transaction
# Compensating transactions for rollback

def create_assignment(self, assignment_data):
    # Step 1: Create assignment (local transaction)
    assignment = self.repository.create(...)
    
    try:
        # Step 2: Update job status (remote service call)
        self.job_service.update_job_status(...)
    except Exception:
        # Compensating transaction: Delete assignment
        self.repository.delete(assignment.id)
        raise
```

**Current Implementation**: Solution 1 (shared in-memory store, no explicit transactions)

**Future Microservices**: Solution 2 (saga pattern with compensating transactions)

### Transaction Boundary Testing

**Unit Tests**: Mock repository to test transaction logic
```python
def test_assignment_creation_rolls_back_on_job_update_failure():
    mock_repository = Mock()
    mock_job_service = Mock()
    mock_job_service.update_job_status.side_effect = Exception("Job service failed")
    
    service = AssignmentService(
        repository=mock_repository,
        job_service=mock_job_service,
        ...
    )
    
    with pytest.raises(Exception):
        service.create_assignment(assignment_data)
    
    # Verify rollback behavior (in future DB implementation)
    # For now, verify assignment was not created
    mock_repository.create.assert_not_called()
```

**Integration Tests**: Test actual transaction behavior with database
```python
def test_assignment_creation_transaction_atomicity(db_session):
    service = AssignmentService(db=db_session, ...)
    
    # Simulate failure during job status update
    with patch.object(service.job_service, 'update_job_status', side_effect=Exception()):
        with pytest.raises(Exception):
            service.create_assignment(assignment_data)
    
    # Verify database state: assignment should NOT exist
    assert db_session.query(Assignment).count() == 0
```



## BFF Aggregation Pattern

The Backend-for-Frontend (BFF) module provides optimized data aggregation for the frontend dashboard.

### BFF Design Principles

1. **No Business Logic**: Pure data aggregation, no transformations
2. **Service Interface Dependencies**: Depends only on service interfaces
3. **Single Request Optimization**: Reduces frontend HTTP requests from 4 to 1
4. **No Repository Access**: All data fetched through service layer
5. **No Interface Needed**: BFF is not consumed by other modules

### BFF Architecture

```mermaid
graph LR
    Frontend[Frontend Dashboard]
    BFF[BFF Service]
    
    TSI[TechnicianServiceInterface]
    JSI[JobServiceInterface]
    ASI[AssignmentServiceInterface]
    LSI[LeaveServiceInterface]
    
    Frontend -->|GET /bff/dashboard| BFF
    BFF -->|get_all_technicians| TSI
    BFF -->|get_all_jobs| JSI
    BFF -->|get_all_assignments| ASI
    BFF -->|get_all_leaves| LSI
    
    BFF -->|Aggregated Response| Frontend
    
    style BFF fill:#e8f5e9
```

### BFF Response Structure

```json
{
  "technicians": [
    {
      "id": "uuid-1",
      "name": "John Doe",
      "region": "North",
      "employmentType": "Full-time",
      "skills": ["Solar O&M", "Electrical L2"],
      "status": "Active",
      "shiftStart": "08:00",
      "shiftEnd": "17:00"
    }
  ],
  "jobs": [
    {
      "id": "uuid-2",
      "title": "Solar Panel Inspection",
      "type": "Inspection",
      "site": "Site A",
      "requiredSkills": ["Solar O&M"],
      "startDate": "2025-02-01",
      "endDate": "2025-02-05",
      "effortDays": 5,
      "status": "Assigned"
    }
  ],
  "assignments": [
    {
      "id": "uuid-3",
      "jobId": "uuid-2",
      "technicianId": "uuid-1",
      "startDate": "2025-02-01",
      "endDate": "2025-02-05"
    }
  ],
  "leaves": [
    {
      "id": "uuid-4",
      "technicianId": "uuid-1",
      "type": "Leave",
      "startDate": "2025-02-10",
      "endDate": "2025-02-12",
      "notes": "Vacation"
    }
  ]
}
```

### BFF vs Individual Endpoints

**Without BFF (4 HTTP requests):**
```javascript
// Frontend must make 4 separate requests
const technicians = await fetch('/technicians');
const jobs = await fetch('/jobs');
const assignments = await fetch('/assignments');
const leaves = await fetch('/leaves');
```

**With BFF (1 HTTP request):**
```javascript
// Frontend makes single request
const dashboard = await fetch('/bff/dashboard');
// Contains: technicians, jobs, assignments, leaves
```

**Benefits:**
- Reduced network latency (1 round-trip vs 4)
- Simplified frontend data loading
- Atomic data snapshot (all data from same point in time)
- Easier error handling (single failure point)

### BFF Implementation Guidelines

**What BFF CAN do:**
- ✅ Call multiple service interfaces
- ✅ Aggregate responses into single payload
- ✅ Return data as-is from services

**What BFF CANNOT do:**
- ❌ Transform or filter data
- ❌ Implement business logic
- ❌ Access repositories directly
- ❌ Make decisions based on data content
- ❌ Cache responses (stateless)

**Example of INCORRECT BFF usage:**
```python
# ❌ BAD: BFF contains business logic
def get_dashboard_data(self):
    technicians = self.technician_service.get_all_technicians()
    
    # ❌ Filtering logic belongs in service layer
    active_technicians = [t for t in technicians if t.status == "Active"]
    
    return DashboardResponse(technicians=active_technicians, ...)
```

**Example of CORRECT BFF usage:**
```python
# ✅ GOOD: Pure aggregation
def get_dashboard_data(self):
    return DashboardResponse(
        technicians=self.technician_service.get_all_technicians(),
        jobs=self.job_service.get_all_jobs(),
        assignments=self.assignment_service.get_all_assignments(),
        leaves=self.leave_service.get_all_leaves()
    )
```

### Future BFF Enhancements

**Potential Additions (if needed):**
1. **Filtered Endpoints**: `/bff/dashboard?region=North`
   - Filtering logic implemented in service layer
   - BFF passes filter parameters to services
2. **Pagination**: `/bff/dashboard?page=1&limit=50`
   - Services implement pagination
   - BFF aggregates paginated results
3. **Partial Loading**: `/bff/dashboard?include=technicians,jobs`
   - Conditional service calls based on query params
   - Reduces payload size for specific use cases



## Shared Module Design

The shared module contains utilities and constants that are used across multiple business modules without introducing coupling.

### Shared Module Structure

```
shared/
├── __init__.py
├── constants.py          # Application-wide constants
├── utils.py              # Pure utility functions
└── exceptions.py         # Custom exception classes (optional)
```

### Allowed Content

**Constants** (`shared/constants.py`):
```python
# Enum-like constants
JOB_TYPES = ["Maintenance", "Inspection", "Repair"]
JOB_STATUSES = ["Assigned", "Unassigned"]
LEAVE_TYPES = ["Leave", "Training", "Blocked"]

# Configuration constants
DATE_FORMAT = "%Y-%m-%d"
TIME_FORMAT = "%H:%M"

# Predefined skills list
AVAILABLE_SKILLS = [
    "Solar O&M",
    "Inverter Maintenance",
    "Electrical L2",
    "Wind Turbine",
    "HV Switching",
    "SCADA",
    "Civil Works"
]
```

**Utilities** (`shared/utils.py`):
```python
from datetime import datetime
from typing import Tuple

def parse_iso_date(date_str: str) -> datetime:
    """Parse ISO 8601 date string to datetime object."""
    return datetime.fromisoformat(date_str)

def format_iso_date(date: datetime) -> str:
    """Format datetime object to ISO 8601 string."""
    return date.strftime("%Y-%m-%d")

def check_date_overlap(
    start1: str, end1: str,
    start2: str, end2: str
) -> bool:
    """
    Check if two date ranges overlap.
    Uses overlap condition: startA <= endB AND endA >= startB
    """
    s1 = parse_iso_date(start1)
    e1 = parse_iso_date(end1)
    s2 = parse_iso_date(start2)
    e2 = parse_iso_date(end2)
    
    return s1 <= e2 and e1 >= s2

def generate_uuid() -> str:
    """Generate UUID string for entity IDs."""
    import uuid
    return str(uuid.uuid4())
```

**Custom Exceptions** (`shared/exceptions.py`):
```python
class TechnicianSchedulingException(Exception):
    """Base exception for application-specific errors."""
    pass

class ValidationException(TechnicianSchedulingException):
    """Raised when business rule validation fails."""
    pass

class ResourceNotFoundException(TechnicianSchedulingException):
    """Raised when requested resource is not found."""
    pass
```

### Prohibited Content

**❌ Business Logic:**
```python
# BAD: Business logic belongs in service layer
def assign_technician_to_job(technician_id, job_id):
    # This is business logic, not a utility
    pass
```

**❌ Data Access:**
```python
# BAD: Data access belongs in repository layer
def get_technician_from_db(technician_id):
    # No database access in shared module
    pass
```

**❌ Service Implementations:**
```python
# BAD: Services belong in module-specific service.py
class SharedService:
    # No service implementations in shared module
    pass
```

**❌ Module-Specific Logic:**
```python
# BAD: Assignment-specific logic belongs in assignments module
def validate_assignment_skills(technician, job):
    # Module-specific logic should not be in shared
    pass
```

### Dependency Rules

**Shared Module:**
- ✅ Can depend on: Standard library, third-party libraries (Pydantic, FastAPI)
- ❌ Cannot depend on: Any business module (technicians, jobs, assignments, etc.)

**Business Modules:**
- ✅ Can depend on: Shared module utilities and constants
- ✅ Can depend on: Other modules' service interfaces
- ❌ Cannot depend on: Other modules' concrete implementations

### Usage Examples

**Using Shared Constants:**
```python
# modules/jobs/service.py
from shared.constants import JOB_STATUSES

class JobService:
    def create_job(self, job_data):
        job = JobResponse(
            id=generate_uuid(),
            status=JOB_STATUSES[1],  # "Unassigned"
            **job_data.model_dump()
        )
        return self.repository.create(job)
```

**Using Shared Utilities:**
```python
# modules/assignments/validator.py
from shared.utils import check_date_overlap

class AssignmentValidator:
    def _has_overlapping_assignment(self, assignment_data, existing_assignments):
        """
        DRY PRINCIPLE: Reuses check_date_overlap() from shared/utils.py
        instead of duplicating overlap logic.
        """
        for existing in existing_assignments:
            if check_date_overlap(
                assignment_data.startDate, assignment_data.endDate,
                existing.startDate, existing.endDate
            ):
                return True
        return False
    
    def _has_leave_conflict(self, assignment_data, leaves):
        """
        DRY PRINCIPLE: Reuses check_date_overlap() from shared/utils.py
        instead of duplicating overlap logic.
        """
        for leave in leaves:
            if check_date_overlap(
                assignment_data.startDate, assignment_data.endDate,
                leave.startDate, leave.endDate
            ):
                return True
        return False
```

### Why Shared Module Matters

1. **DRY Principle**: Avoid duplicating utility functions across modules
2. **Consistency**: Centralized constants ensure consistent values
3. **No Coupling**: Pure functions don't create dependencies between business modules
4. **Easy Testing**: Utilities can be tested independently
5. **Future Microservices**: Shared utilities can be extracted to a library package



## Error Handling

### HTTP Status Code Strategy

| Status Code | Use Case | Example |
|-------------|----------|---------|
| 200 OK | Successful GET request | Retrieve technician list |
| 201 Created | Successful POST request | Create new job |
| 204 No Content | Successful DELETE request | Delete assignment |
| 400 Bad Request | Business rule violation | Technician lacks required skills |
| 404 Not Found | Resource does not exist | Technician ID not found |
| 409 Conflict | State conflict | Overlapping assignment |
| 422 Unprocessable Entity | Validation error | Invalid date format |
| 500 Internal Server Error | Unexpected server error | Unhandled exception |

### Error Response Format

All error responses follow a consistent structure:

```json
{
  "detail": "Human-readable error message"
}
```

**Examples:**

```json
// 404 Not Found
{
  "detail": "Technician not found"
}

// 400 Bad Request
{
  "detail": "Technician does not have required skills"
}

// 409 Conflict
{
  "detail": "Technician has overlapping assignment"
}

// 422 Validation Error (Pydantic)
{
  "detail": [
    {
      "loc": ["body", "startDate"],
      "msg": "field required",
      "type": "value_error.missing"
    }
  ]
}
```

### Exception Handling Strategy

**Layer-Specific Error Handling:**

1. **Router Layer**: Catches service exceptions, converts to HTTP responses
2. **Service Layer**: Raises HTTPException for business rule violations
3. **Repository Layer**: Returns None for not found, raises exceptions for data errors
4. **Validator Layer**: Returns ValidationResult with error details

**Implementation Pattern:**

```python
# Service Layer
from fastapi import HTTPException, status

class AssignmentService:
    def create_assignment(self, assignment_data):
        technician = self.technician_service.get_technician_by_id(assignment_data.technicianId)
        if not technician:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Technician not found"
            )
        
        validation_result = self.validator.validate_assignment(...)
        if not validation_result.is_valid:
            raise HTTPException(
                status_code=validation_result.status_code,
                detail=validation_result.error_message
            )
        
        # Proceed with creation
```

```python
# Router Layer
from fastapi import APIRouter, HTTPException

@router.delete("/{assignment_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_assignment(assignment_id: str, service: AssignmentServiceInterface = Depends(...)):
    if not service.delete_assignment(assignment_id):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Assignment not found"
        )
    # Return 204 No Content (no body)
```

### Global Exception Handler

```python
# main.py
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

app = FastAPI()

@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    """Catch-all handler for unexpected exceptions."""
    # Log the exception
    logger.error(f"Unhandled exception: {exc}", exc_info=True)
    
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal server error"}
    )
```

### Validation Error Handling

**Pydantic Validation:**
- Automatic validation of request bodies
- Returns 422 with detailed error information
- No custom handling needed

**Business Rule Validation:**
- Implemented in AssignmentValidator
- Returns structured ValidationResult
- Service layer converts to HTTPException

**Example Validation Flow:**

```python
# Validator returns structured result
validation_result = ValidationResult(
    is_valid=False,
    error_message="Technician does not have required skills",
    status_code=400
)

# Service converts to HTTP exception
if not validation_result.is_valid:
    raise HTTPException(
        status_code=validation_result.status_code,
        detail=validation_result.error_message
    )
```



## Future Microservice Extraction

The modular monolith architecture is designed to support extraction of modules into independent microservices deployed on AWS ECS Fargate.

### Extraction Strategy

```mermaid
graph TB
    subgraph "Phase 1: Modular Monolith"
        Monolith[Single FastAPI Application]
        TechMod[Technicians Module]
        JobMod[Jobs Module]
        AssignMod[Assignments Module]
        LeaveMod[Leaves Module]
        
        Monolith --> TechMod
        Monolith --> JobMod
        Monolith --> AssignMod
        Monolith --> LeaveMod
    end
    
    subgraph "Phase 2: Microservices on ECS Fargate"
        ALB[Application Load Balancer]
        
        TechService[Technicians Service<br/>ECS Task]
        JobService[Jobs Service<br/>ECS Task]
        AssignService[Assignments Service<br/>ECS Task]
        LeaveService[Leaves Service<br/>ECS Task]
        
        TechDB[(Technicians DB<br/>RDS)]
        JobDB[(Jobs DB<br/>RDS)]
        AssignDB[(Assignments DB<br/>RDS)]
        LeaveDB[(Leaves DB<br/>RDS)]
        
        ALB --> TechService
        ALB --> JobService
        ALB --> AssignService
        ALB --> LeaveService
        
        TechService --> TechDB
        JobService --> JobDB
        AssignService --> AssignDB
        LeaveService --> LeaveDB
        
        AssignService -.HTTP.-> TechService
        AssignService -.HTTP.-> JobService
        AssignService -.HTTP.-> LeaveService
    end
    
    style Monolith fill:#e3f2fd
    style TechService fill:#c8e6c9
    style JobService fill:#c8e6c9
    style AssignService fill:#c8e6c9
    style LeaveService fill:#c8e6c9
```

### Module Extraction Checklist

**Prerequisites for Extraction:**
- ✅ Module has clear service interface
- ✅ Module uses dependency injection
- ✅ No direct repository access from other modules
- ✅ No circular dependencies
- ✅ Stateless service design

**Extraction Steps:**

1. **Create Standalone FastAPI Application**
   ```python
   # technicians-service/main.py
   from fastapi import FastAPI
   from modules.technicians.router import router
   
   app = FastAPI(title="Technicians Service")
   app.include_router(router)
   ```

2. **Replace In-Memory Repository with Database**
   ```python
   # Before: In-memory
   class TechnicianRepository:
       def __init__(self):
           self._store: Dict[str, TechnicianResponse] = {}
   
   # After: Database
   class TechnicianRepository:
       def __init__(self, db: Session):
           self.db = db
       
       def get_all(self) -> List[TechnicianResponse]:
           technicians = self.db.query(TechnicianModel).all()
           return [TechnicianResponse.from_orm(t) for t in technicians]
   ```

3. **Convert Service Interface Dependencies to HTTP Clients**
   ```python
   # Before: Direct service interface dependency
   class AssignmentService:
       def __init__(self, technician_service: TechnicianServiceInterface):
           self.technician_service = technician_service
   
   # After: HTTP client implementing same interface
   class TechnicianServiceHTTPClient(TechnicianServiceInterface):
       def __init__(self, base_url: str):
           self.base_url = base_url
       
       def get_technician_by_id(self, technician_id: str):
           response = requests.get(f"{self.base_url}/technicians/{technician_id}")
           return TechnicianResponse(**response.json())
   ```

4. **Containerize with Docker**
   ```dockerfile
   # Dockerfile
   FROM python:3.11-slim
   WORKDIR /app
   COPY requirements.txt .
   RUN pip install -r requirements.txt
   COPY . .
   CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
   ```

5. **Deploy to ECS Fargate**
   ```yaml
   # task-definition.json
   {
     "family": "technicians-service",
     "networkMode": "awsvpc",
     "requiresCompatibilities": ["FARGATE"],
     "cpu": "256",
     "memory": "512",
     "containerDefinitions": [
       {
         "name": "technicians-service",
         "image": "technicians-service:latest",
         "portMappings": [{"containerPort": 8000}]
       }
     ]
   }
   ```

### Service Communication Patterns

**Synchronous HTTP (Current Design):**
- AssignmentService calls TechnicianService via HTTP
- Simple request/response pattern
- Suitable for low-latency requirements

**Asynchronous Messaging (Future Enhancement):**
- Use AWS SQS/SNS for event-driven communication
- Example: Job status change publishes event
- AssignmentService subscribes to job events

**Service Mesh (Advanced):**
- AWS App Mesh for service-to-service communication
- Automatic retries, circuit breakers, observability
- Recommended for production microservices

### Data Management Strategies

**Database per Service:**
- Each microservice owns its database
- No shared database access
- Data consistency via eventual consistency patterns

**Data Synchronization:**
- Event-driven updates between services
- Example: Technician updated → publish event → AssignmentService updates cache

**API Gateway:**
- AWS API Gateway or ALB for routing
- Centralized authentication/authorization
- Rate limiting and throttling

### Deployment Architecture

**ECS Fargate Benefits:**
- Serverless container orchestration
- Auto-scaling based on load
- No EC2 instance management
- Pay-per-use pricing

**Infrastructure as Code:**
```python
# AWS CDK example
from aws_cdk import aws_ecs as ecs
from aws_cdk import aws_ecs_patterns as ecs_patterns

technicians_service = ecs_patterns.ApplicationLoadBalancedFargateService(
    self, "TechniciansService",
    task_image_options=ecs_patterns.ApplicationLoadBalancedTaskImageOptions(
        image=ecs.ContainerImage.from_registry("technicians-service:latest"),
        container_port=8000
    ),
    desired_count=2,
    cpu=256,
    memory_limit_mib=512
)
```

### Migration Path

**Phase 1: Modular Monolith (Current)**
- Single deployment unit
- In-memory data storage
- Direct service interface calls

**Phase 2: Monolith + Database**
- Replace in-memory repositories with database
- Keep monolithic deployment
- Validate database integration

**Phase 3: Extract Read-Heavy Services**
- Extract Technicians, Jobs, Skills (read-heavy)
- Keep Assignments in monolith (orchestrator)
- Validate inter-service communication

**Phase 4: Extract Orchestrator**
- Extract Assignments service
- Convert service dependencies to HTTP clients
- Full microservices architecture

**Phase 5: Optimize**
- Add caching (Redis)
- Implement event-driven patterns
- Add service mesh for resilience



## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

The Technician Scheduling Backend has several core business rules that can be expressed as universal properties suitable for property-based testing. These properties focus on the assignment validation logic and job status management, which are the most complex and critical parts of the system.

### Property 1: Skill Matching Validation

*For any* technician and job combination, the assignment validator SHALL correctly determine whether the technician possesses at least one skill from the job's required skills list, where a match exists if and only if the intersection of technician skills and required skills is non-empty.

**Validates: Requirements 3.5**

**Rationale**: Skill matching is a fundamental business rule that must work correctly across all possible combinations of technician skills and job requirements. Property-based testing can generate diverse skill combinations to verify the logic handles all cases correctly.

**Test Strategy**: Generate random technicians with varying skill sets and jobs with varying required skills. Verify that:
- When skills overlap, validation passes
- When skills don't overlap, validation fails with appropriate error
- Edge cases like empty skill lists are handled correctly

---

### Property 2: Date Range Overlap Detection

*For any* two date ranges (startA, endA) and (startB, endB), the overlap detection logic SHALL correctly identify overlaps using the condition: startA <= endB AND endA >= startB, returning true if and only if the ranges share at least one common date.

**Validates: Requirements 3.7, 3.9**

**Rationale**: Date range overlap detection is used for both assignment conflict detection and leave conflict detection. This is a pure mathematical property that must work correctly for all possible date range combinations, including edge cases like same-day ranges, adjacent ranges, and fully contained ranges.

**Test Strategy**: Generate random date range pairs and verify:
- Overlapping ranges are correctly identified
- Non-overlapping ranges return false
- Edge cases: same start/end dates, adjacent dates, fully contained ranges
- The logic is symmetric (order of ranges doesn't matter)

---

### Property 3: Job Status Update on Assignment Creation

*For any* valid assignment creation, the job status SHALL be updated from any previous state to "Assigned" immediately after the assignment is successfully created and persisted.

**Validates: Requirements 3.12**

**Rationale**: Job status must accurately reflect whether the job has assignments. This property ensures that the orchestration logic correctly updates job status as a side effect of assignment creation.

**Test Strategy**: Generate random valid assignments and verify:
- Job status becomes "Assigned" after first assignment
- Job status remains "Assigned" after additional assignments
- Status update occurs atomically with assignment creation

---

### Property 4: Job Status Update on Assignment Deletion

*For any* job with assignments, when assignments are deleted, the job status SHALL be "Unassigned" if and only if zero assignments remain, and SHALL be "Assigned" if and only if one or more assignments remain.

**Validates: Requirements 4.5, 4.6**

**Rationale**: Job status must accurately reflect the current assignment count. This property ensures the deletion logic correctly updates status based on remaining assignments.

**Test Strategy**: Generate jobs with varying numbers of assignments and verify:
- Deleting the last assignment sets status to "Unassigned"
- Deleting one of multiple assignments keeps status "Assigned"
- Status update is consistent regardless of deletion order



## Testing Strategy

The testing strategy employs a comprehensive approach combining unit tests, property-based tests, and integration tests to ensure correctness and maintainability.

### Testing Pyramid

```
                    ┌─────────────────┐
                    │  Integration    │  ← Full API tests
                    │     Tests       │     (10-20 tests)
                    └─────────────────┘
                  ┌───────────────────────┐
                  │   Property-Based      │  ← Business logic
                  │       Tests           │     (4 properties × 100 iterations)
                  └───────────────────────┘
              ┌─────────────────────────────────┐
              │        Unit Tests               │  ← Component isolation
              │   (Mocked dependencies)         │     (50-100 tests)
              └─────────────────────────────────┘
```

### Unit Testing Strategy

**Scope**: Test individual components in isolation with mocked dependencies.

**Focus Areas:**
- Service layer logic with mocked repositories and service interfaces
- Validator logic with direct input/output testing
- Repository CRUD operations with in-memory store
- Router endpoint handling with mocked services

**Example Unit Test:**
```python
def test_assignment_service_creates_assignment_with_valid_data():
    # Arrange: Mock all dependencies
    mock_technician_service = Mock(spec=TechnicianServiceInterface)
    mock_technician_service.get_technician_by_id.return_value = TechnicianResponse(
        id="tech-1",
        name="John Doe",
        skills=["Solar O&M"],
        ...
    )
    
    mock_job_service = Mock(spec=JobServiceInterface)
    mock_job_service.get_job_by_id.return_value = JobResponse(
        id="job-1",
        requiredSkills=["Solar O&M"],
        ...
    )
    
    mock_validator = Mock(spec=AssignmentValidator)
    mock_validator.validate_assignment.return_value = ValidationResult(is_valid=True)
    
    mock_repository = Mock(spec=AssignmentRepository)
    
    service = AssignmentService(
        repository=mock_repository,
        validator=mock_validator,
        technician_service=mock_technician_service,
        job_service=mock_job_service,
        leave_service=Mock()
    )
    
    # Act
    assignment_data = AssignmentCreate(
        technicianId="tech-1",
        jobId="job-1",
        startDate="2025-02-01",
        endDate="2025-02-05"
    )
    result = service.create_assignment(assignment_data)
    
    # Assert
    assert result is not None
    mock_repository.create.assert_called_once()
    mock_job_service.update_job_status.assert_called_once_with("job-1", "Assigned")
```

### Property-Based Testing Strategy

**Library**: Hypothesis (Python property-based testing library)

**Configuration**: Minimum 100 iterations per property test to ensure comprehensive input coverage.

**Property Test Structure:**
```python
from hypothesis import given, strategies as st
import hypothesis

# Configure minimum iterations
hypothesis.settings.register_profile("ci", max_examples=100)
hypothesis.settings.load_profile("ci")

@given(
    technician_skills=st.lists(st.sampled_from(AVAILABLE_SKILLS), min_size=1, max_size=5),
    required_skills=st.lists(st.sampled_from(AVAILABLE_SKILLS), min_size=1, max_size=3)
)
def test_property_skill_matching_validation(technician_skills, required_skills):
    """
    Feature: technician-scheduling-backend, Property 1: Skill Matching Validation
    
    For any technician and job combination, the assignment validator SHALL correctly
    determine whether the technician possesses at least one skill from the job's
    required skills list.
    """
    # Arrange
    validator = AssignmentValidator()
    technician = TechnicianResponse(
        id="test-tech",
        name="Test Technician",
        skills=technician_skills,
        region="Test",
        employmentType="Full-time",
        status="Active",
        shiftStart="08:00",
        shiftEnd="17:00"
    )
    job = JobResponse(
        id="test-job",
        title="Test Job",
        type="Maintenance",
        site="Test Site",
        requiredSkills=required_skills,
        startDate="2025-02-01",
        endDate="2025-02-05",
        effortDays=5,
        status="Unassigned"
    )
    
    # Act
    has_skills = validator._has_required_skills(technician, job)
    
    # Assert: Verify property holds
    expected_match = bool(set(technician_skills) & set(required_skills))
    assert has_skills == expected_match, \
        f"Skill matching failed: technician={technician_skills}, required={required_skills}"
```

**Property Test Tags**: Each property test MUST include a comment tag referencing the design document property:

```python
"""
Feature: technician-scheduling-backend, Property 1: Skill Matching Validation
"""
```

### Integration Testing Strategy

**Scope**: Test complete request/response flows through the API with real dependencies.

**Focus Areas:**
- Full HTTP request/response cycles
- End-to-end validation flows
- Error handling and status codes
- BFF aggregation correctness
- Repository data persistence

**Example Integration Test:**
```python
from fastapi.testclient import TestClient

def test_create_assignment_with_overlapping_dates_returns_409():
    # Arrange: Use real FastAPI test client
    client = TestClient(app)
    
    # Create first assignment
    assignment1 = {
        "technicianId": "tech-1",
        "jobId": "job-1",
        "startDate": "2025-02-01",
        "endDate": "2025-02-05"
    }
    response1 = client.post("/assignments", json=assignment1)
    assert response1.status_code == 201
    
    # Act: Try to create overlapping assignment
    assignment2 = {
        "technicianId": "tech-1",  # Same technician
        "jobId": "job-2",
        "startDate": "2025-02-03",  # Overlaps with assignment1
        "endDate": "2025-02-07"
    }
    response2 = client.post("/assignments", json=assignment2)
    
    # Assert
    assert response2.status_code == 409
    assert "overlapping assignment" in response2.json()["detail"].lower()
```

### Test Organization

```
tests/
├── unit/
│   ├── test_technician_service.py
│   ├── test_job_service.py
│   ├── test_assignment_service.py
│   ├── test_assignment_validator.py
│   ├── test_leave_service.py
│   ├── test_skill_service.py
│   └── test_bff_service.py
├── property/
│   ├── test_property_skill_matching.py
│   ├── test_property_date_overlap.py
│   ├── test_property_job_status_creation.py
│   └── test_property_job_status_deletion.py
├── integration/
│   ├── test_technicians_api.py
│   ├── test_jobs_api.py
│   ├── test_assignments_api.py
│   ├── test_leaves_api.py
│   ├── test_skills_api.py
│   └── test_bff_api.py
└── conftest.py  # Shared fixtures
```

### Test Coverage Goals

| Layer | Target Coverage | Focus |
|-------|----------------|-------|
| Service Layer | 90%+ | Business logic and orchestration |
| Validator Layer | 100% | Pure validation functions |
| Repository Layer | 80%+ | CRUD operations |
| Router Layer | 80%+ | Endpoint handling |
| Overall | 85%+ | Comprehensive coverage |

### Continuous Integration

**Pre-commit Checks:**
- Run unit tests (fast feedback)
- Run type checking with mypy
- Run linting with ruff

**CI Pipeline:**
1. Run all unit tests
2. Run property-based tests (100 iterations each)
3. Run integration tests
4. Generate coverage report
5. Fail build if coverage < 85%

**Test Execution Time:**
- Unit tests: < 5 seconds
- Property tests: < 30 seconds (4 properties × 100 iterations)
- Integration tests: < 10 seconds
- Total: < 1 minute



## API Specification

### Base URL

```
http://localhost:8000
```

### Endpoints Summary

| Method | Endpoint | Description | Status Codes |
|--------|----------|-------------|--------------|
| GET | `/technicians` | List all technicians | 200 |
| GET | `/technicians/{id}` | Get technician by ID | 200, 404 |
| GET | `/jobs` | List all jobs | 200 |
| POST | `/jobs` | Create new job | 201, 422 |
| GET | `/assignments` | List all assignments | 200 |
| POST | `/assignments` | Create new assignment | 201, 400, 404, 409, 422 |
| DELETE | `/assignments/{id}` | Delete assignment | 204, 404 |
| GET | `/leaves` | List all leaves | 200 |
| POST | `/leaves` | Create new leave | 201, 422 |
| GET | `/skills` | List all skills | 200 |
| GET | `/bff/dashboard` | Get aggregated dashboard data | 200 |

### Detailed Endpoint Specifications

#### Technicians

**GET /technicians**
```http
GET /technicians HTTP/1.1

Response: 200 OK
[
  {
    "id": "uuid-string",
    "name": "John Doe",
    "region": "North",
    "employmentType": "Full-time",
    "skills": ["Solar O&M", "Electrical L2"],
    "status": "Active",
    "shiftStart": "08:00",
    "shiftEnd": "17:00"
  }
]
```

**GET /technicians/{id}**
```http
GET /technicians/uuid-123 HTTP/1.1

Response: 200 OK
{
  "id": "uuid-123",
  "name": "John Doe",
  ...
}

Response: 404 Not Found
{
  "detail": "Technician not found"
}
```

#### Jobs

**GET /jobs**
```http
GET /jobs HTTP/1.1

Response: 200 OK
[
  {
    "id": "uuid-string",
    "title": "Solar Panel Inspection",
    "type": "Inspection",
    "site": "Site A",
    "requiredSkills": ["Solar O&M"],
    "startDate": "2025-02-01",
    "endDate": "2025-02-05",
    "effortDays": 5,
    "status": "Unassigned"
  }
]
```

**POST /jobs**
```http
POST /jobs HTTP/1.1
Content-Type: application/json

{
  "title": "Inverter Maintenance",
  "type": "Maintenance",
  "site": "Site B",
  "requiredSkills": ["Inverter Maintenance"],
  "startDate": "2025-02-10",
  "endDate": "2025-02-12",
  "effortDays": 3
}

Response: 201 Created
{
  "id": "generated-uuid",
  "title": "Inverter Maintenance",
  "type": "Maintenance",
  "site": "Site B",
  "requiredSkills": ["Inverter Maintenance"],
  "startDate": "2025-02-10",
  "endDate": "2025-02-12",
  "effortDays": 3,
  "status": "Unassigned"
}

Response: 422 Unprocessable Entity
{
  "detail": [
    {
      "loc": ["body", "title"],
      "msg": "field required",
      "type": "value_error.missing"
    }
  ]
}
```

#### Assignments

**GET /assignments**
```http
GET /assignments HTTP/1.1

Response: 200 OK
[
  {
    "id": "uuid-string",
    "jobId": "job-uuid",
    "technicianId": "tech-uuid",
    "startDate": "2025-02-01",
    "endDate": "2025-02-05"
  }
]
```

**POST /assignments**
```http
POST /assignments HTTP/1.1
Content-Type: application/json

{
  "jobId": "job-uuid",
  "technicianId": "tech-uuid",
  "startDate": "2025-02-01",
  "endDate": "2025-02-05"
}

Response: 201 Created
{
  "id": "generated-uuid",
  "jobId": "job-uuid",
  "technicianId": "tech-uuid",
  "startDate": "2025-02-01",
  "endDate": "2025-02-05"
}

Response: 400 Bad Request
{
  "detail": "Technician does not have required skills"
}

Response: 404 Not Found
{
  "detail": "Technician not found"
}

Response: 409 Conflict
{
  "detail": "Technician has overlapping assignment"
}

Response: 409 Conflict
{
  "detail": "Technician is on leave during this period"
}
```

**DELETE /assignments/{id}**
```http
DELETE /assignments/uuid-123 HTTP/1.1

Response: 204 No Content

Response: 404 Not Found
{
  "detail": "Assignment not found"
}
```

#### Leaves

**GET /leaves**
```http
GET /leaves HTTP/1.1

Response: 200 OK
[
  {
    "id": "uuid-string",
    "technicianId": "tech-uuid",
    "type": "Leave",
    "startDate": "2025-02-10",
    "endDate": "2025-02-12",
    "notes": "Vacation"
  }
]
```

**POST /leaves**
```http
POST /leaves HTTP/1.1
Content-Type: application/json

{
  "technicianId": "tech-uuid",
  "type": "Leave",
  "startDate": "2025-02-10",
  "endDate": "2025-02-12",
  "notes": "Vacation"
}

Response: 201 Created
{
  "id": "generated-uuid",
  "technicianId": "tech-uuid",
  "type": "Leave",
  "startDate": "2025-02-10",
  "endDate": "2025-02-12",
  "notes": "Vacation"
}
```

#### Skills

**GET /skills**
```http
GET /skills HTTP/1.1

Response: 200 OK
[
  "Solar O&M",
  "Inverter Maintenance",
  "Electrical L2",
  "Wind Turbine",
  "HV Switching",
  "SCADA",
  "Civil Works"
]
```

#### BFF Dashboard

**GET /bff/dashboard**
```http
GET /bff/dashboard HTTP/1.1

Response: 200 OK
{
  "technicians": [...],
  "jobs": [...],
  "assignments": [...],
  "leaves": [...]
}
```

### CORS Configuration

For frontend integration, the API should enable CORS:

```python
from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],  # Vite dev server
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

### API Documentation

FastAPI automatically generates interactive API documentation:

- **Swagger UI**: `http://localhost:8000/docs`
- **ReDoc**: `http://localhost:8000/redoc`
- **OpenAPI Schema**: `http://localhost:8000/openapi.json`



## Implementation Notes

### Application Entry Point

**main.py**:
```python
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from modules.technicians.router import router as technicians_router
from modules.jobs.router import router as jobs_router
from modules.assignments.router import router as assignments_router
from modules.leaves.router import router as leaves_router
from modules.skills.router import router as skills_router
from modules.bff.router import router as bff_router

app = FastAPI(
    title="Technician Scheduling Backend",
    description="Production-grade REST API for technician scheduling",
    version="1.0.0"
)

# CORS middleware for frontend integration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(technicians_router)
app.include_router(jobs_router)
app.include_router(assignments_router)
app.include_router(leaves_router)
app.include_router(skills_router)
app.include_router(bff_router)

@app.get("/")
def root():
    return {
        "message": "Technician Scheduling Backend API",
        "docs": "/docs",
        "version": "1.0.0"
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
```

### Development Setup

**requirements.txt**:
```
fastapi==0.109.0
uvicorn[standard]==0.27.0
pydantic==2.5.3
python-multipart==0.0.6
```

**requirements-dev.txt**:
```
pytest==7.4.4
pytest-cov==4.1.0
hypothesis==6.98.0
httpx==0.26.0
mypy==1.8.0
ruff==0.1.14
```

**Running the Application**:
```bash
# Install dependencies
pip install -r requirements.txt

# Run development server
uvicorn main:app --reload --port 8000

# Run with auto-reload
python main.py
```

**Running Tests**:
```bash
# Install dev dependencies
pip install -r requirements-dev.txt

# Run all tests
pytest

# Run with coverage
pytest --cov=modules --cov-report=html

# Run only unit tests
pytest tests/unit/

# Run only property tests
pytest tests/property/

# Run only integration tests
pytest tests/integration/
```

### Data Seeding Strategy

Each repository should implement `_seed_data()` method to pre-populate the in-memory store:

```python
class TechnicianRepository:
    def _seed_data(self):
        """Pre-populate with 15+ technician records."""
        seed_technicians = [
            TechnicianResponse(
                id=str(uuid.uuid4()),
                name="John Doe",
                region="North",
                employmentType="Full-time",
                skills=["Solar O&M", "Electrical L2"],
                status="Active",
                shiftStart="08:00",
                shiftEnd="17:00"
            ),
            # ... 14 more technicians
        ]
        for tech in seed_technicians:
            self._store[tech.id] = tech
```

**Seed Data Requirements:**
- Technicians: 15+ records with diverse skills and regions
- Jobs: 20+ records with various types and skill requirements
- Assignments: 10+ records linking technicians to jobs
- Leaves: 15+ records with different leave types
- Skills: 7 predefined skills (fixed list)

### Type Checking Configuration

**mypy.ini**:
```ini
[mypy]
python_version = 3.11
warn_return_any = True
warn_unused_configs = True
disallow_untyped_defs = True
disallow_incomplete_defs = True
check_untyped_defs = True
no_implicit_optional = True
warn_redundant_casts = True
warn_unused_ignores = True
warn_no_return = True
```

### Code Quality Configuration

**pyproject.toml** (for ruff):
```toml
[tool.ruff]
line-length = 100
target-version = "py311"

[tool.ruff.lint]
select = ["E", "F", "I", "N", "W"]
ignore = ["E501"]  # Line too long (handled by formatter)
```

### Environment Configuration

**core/config.py**:
```python
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    app_name: str = "Technician Scheduling Backend"
    debug: bool = True
    cors_origins: list[str] = ["http://localhost:5173"]
    
    class Config:
        env_file = ".env"

settings = Settings()
```

**.env** (optional):
```
DEBUG=true
CORS_ORIGINS=http://localhost:5173,http://localhost:3000
```

### Logging Configuration

```python
import logging

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s"
)

logger = logging.getLogger(__name__)
```

### Performance Considerations

**Current Design (In-Memory):**
- Fast read/write operations (O(1) for ID lookups)
- No network latency
- Limited by available RAM
- Data lost on restart

**Future Optimizations:**
1. **Caching**: Add Redis for frequently accessed data
2. **Database Indexing**: Index on foreign keys (technicianId, jobId)
3. **Pagination**: Implement limit/offset for large result sets
4. **Async Operations**: Use async/await for I/O-bound operations
5. **Connection Pooling**: Configure database connection pool

### Security Considerations

**Current Design (Prototype):**
- No authentication/authorization
- No input sanitization beyond Pydantic validation
- No rate limiting

**Production Requirements:**
1. **Authentication**: JWT tokens or OAuth2
2. **Authorization**: Role-based access control (RBAC)
3. **Input Validation**: Additional business rule validation
4. **Rate Limiting**: Prevent abuse with rate limiting middleware
5. **HTTPS**: TLS/SSL for encrypted communication
6. **SQL Injection Prevention**: Use parameterized queries (when adding database)
7. **CORS**: Restrict origins to known frontend domains

### Deployment Checklist

**Pre-Deployment:**
- [ ] All tests passing (unit, property, integration)
- [ ] Code coverage ≥ 85%
- [ ] Type checking passes (mypy)
- [ ] Linting passes (ruff)
- [ ] API documentation reviewed
- [ ] Environment variables configured
- [ ] CORS origins set correctly

**Deployment:**
- [ ] Build Docker image
- [ ] Push to container registry
- [ ] Deploy to ECS Fargate (or chosen platform)
- [ ] Configure health checks
- [ ] Set up monitoring and logging
- [ ] Configure auto-scaling policies

**Post-Deployment:**
- [ ] Verify API endpoints respond correctly
- [ ] Check logs for errors
- [ ] Monitor performance metrics
- [ ] Test frontend integration



## Requirements Traceability Matrix

This section maps each requirement from the requirements document to the corresponding design elements.

| Requirement | Design Element | Implementation Location |
|-------------|----------------|------------------------|
| **1. Technician Management** |
| 1.1 GET /technicians | Technicians Router | `modules/technicians/router.py` |
| 1.2 GET /technicians/{id} | Technicians Router | `modules/technicians/router.py` |
| 1.3 404 for missing ID | Error Handling | `modules/technicians/router.py` |
| 1.4 15+ pre-seeded records | Repository Seeding | `modules/technicians/repository.py` |
| 1.5 Skills validation | Property 1 (tested) | `modules/technicians/schemas.py` |
| **2. Job Management** |
| 2.1 GET /jobs | Jobs Router | `modules/jobs/router.py` |
| 2.2 POST /jobs | Jobs Router | `modules/jobs/router.py` |
| 2.3 422 validation errors | Pydantic Validation | `modules/jobs/schemas.py` |
| 2.4 20+ pre-seeded records | Repository Seeding | `modules/jobs/repository.py` |
| 2.5 Type enum validation | Pydantic Schema | `modules/jobs/schemas.py` |
| 2.6 Status enum validation | Pydantic Schema | `modules/jobs/schemas.py` |
| **3. Assignment Creation** |
| 3.1 POST /assignments | Assignments Router | `modules/assignments/router.py` |
| 3.2 UUID generation | Service Layer | `modules/assignments/service.py` |
| 3.3 Validator delegation | Service Architecture | `modules/assignments/service.py` |
| 3.4 Pure validator | Validator Design | `modules/assignments/validator.py` |
| 3.5 Skill verification | Property 1 | `modules/assignments/validator.py` |
| 3.6 Skill error 400 | Error Handling | `modules/assignments/validator.py` |
| 3.7 Overlap detection | Property 2 | `modules/assignments/validator.py` |
| 3.8 Overlap error 409 | Error Handling | `modules/assignments/validator.py` |
| 3.9 Leave conflict | Property 2 | `modules/assignments/validator.py` |
| 3.10 Leave error 409 | Error Handling | `modules/assignments/validator.py` |
| 3.11 Datetime comparison | Validator Implementation | `modules/assignments/validator.py` |
| 3.12 Job status update | Property 3 | `modules/assignments/service.py` |
| 3.13-3.17 Service interfaces | Dependency Injection | `core/dependencies.py` |
| **4. Assignment Retrieval/Deletion** |
| 4.1 GET /assignments | Assignments Router | `modules/assignments/router.py` |
| 4.2 DELETE /assignments/{id} | Assignments Router | `modules/assignments/router.py` |
| 4.3 404 for missing ID | Error Handling | `modules/assignments/router.py` |
| 4.4 Check remaining | Service Logic | `modules/assignments/service.py` |
| 4.5 Status to Unassigned | Property 4 | `modules/assignments/service.py` |
| 4.6 Status stays Assigned | Property 4 | `modules/assignments/service.py` |
| 4.7 JobServiceInterface | Dependency Injection | `core/dependencies.py` |
| 4.8 10+ pre-seeded records | Repository Seeding | `modules/assignments/repository.py` |
| **5. Leave Management** |
| 5.1 GET /leaves | Leaves Router | `modules/leaves/router.py` |
| 5.2 POST /leaves | Leaves Router | `modules/leaves/router.py` |
| 5.3 422 validation | Pydantic Validation | `modules/leaves/schemas.py` |
| 5.4 Type enum | Pydantic Schema | `modules/leaves/schemas.py` |
| 5.5 15+ pre-seeded records | Repository Seeding | `modules/leaves/repository.py` |
| **6. Skills Management** |
| 6.1 GET /skills | Skills Router | `modules/skills/router.py` |
| 6.2 7 predefined skills | Repository Data | `modules/skills/repository.py` |
| **7. BFF Dashboard** |
| 7.1 GET /bff/dashboard | BFF Router | `modules/bff/router.py` |
| 7.2-7.5 Service interfaces | BFF Service | `modules/bff/service.py` |
| 7.6 No repository access | Architecture | `modules/bff/service.py` |
| 7.7 No business logic | BFF Design | `modules/bff/service.py` |
| 7.8 Aggregation only | BFF Pattern | `modules/bff/service.py` |
| 7.9 No concrete imports | Dependency Injection | `core/dependencies.py` |
| **8. Modular Architecture** |
| 8.1 Module organization | Folder Structure | `modules/` directory |
| 8.2 Router→Service→Repo | Architecture Pattern | All modules |
| 8.3 Router layer | HTTP Handling | `*/router.py` files |
| 8.4 Service layer | Business Logic | `*/service.py` files |
| 8.5 Repository layer | Data Access | `*/repository.py` files |
| 8.6 Cross-module calls | Service Interfaces | `*/interfaces.py` files |
| 8.7 No direct repo access | Architecture Rules | Enforced by design |
| 8.8 Independent deployment | Microservice Strategy | Future extraction plan |
| 8.9 No shared state | Stateless Services | Service design |
| 8.10 Loose coupling | Interface Abstraction | `*/interfaces.py` files |
| **9. Service Interfaces & DI** |
| 9.1 Service interfaces | Interface Files | `*/interfaces.py` files |
| 9.2 No implementation | ABC Pattern | All interfaces |
| 9.3 ABC/Protocol | Python ABC | All interfaces |
| 9.4 Interface location | File Convention | `modules/*/interfaces.py` |
| 9.5-9.9 Module interfaces | Interface Definitions | Each module |
| 9.10 Implement interface | Service Classes | `*/service.py` files |
| 9.11 Depend on interface | Cross-module Deps | Service constructors |
| 9.12 No concrete imports | Import Rules | Enforced by design |
| 9.13 Centralized DI | DI Configuration | `core/dependencies.py` |
| 9.14 FastAPI Depends | Router Injection | All routers |
| 9.15 Constructor injection | Service Pattern | All services |
| 9.16 Wiring in core/deps | DI Implementation | `core/dependencies.py` |
| 9.17 No direct instantiation | Service Creation | Via DI only |
| 9.18 Easy testing | Mock Interfaces | Test strategy |
| **10. Circular Dependency Prevention** |
| 10.1 One-way flow | Dependency Graph | Architecture diagram |
| 10.2 No circular deps | DAG Structure | Enforced by design |
| 10.3 Module A→B, not B→A | Dependency Rules | Architecture |
| 10.4 Interface contracts | Service Interfaces | All interfaces |
| 10.5 Repo no service deps | Layer Separation | Repository design |
| 10.6 Service no router deps | Layer Separation | Service design |
| 10.7 DAG structure | Dependency Graph | Architecture diagram |
| 10.8 Interface abstraction | Breaking Cycles | Interface pattern |
| 10.9 Event-based alt | Future Enhancement | Design notes |
| 10.10 Startup validation | Validation Logic | `main.py` (future) |
| **11. Shared Module** |
| 11.1 /shared module | Shared Utilities | `shared/` directory |
| 11.2 Utilities/constants | Module Content | `shared/utils.py`, `shared/constants.py` |
| 11.3 No business logic | Content Rules | Enforced by design |
| 11.4 No module deps | Dependency Rules | Shared design |
| 11.5 No coupling | Independence | Shared pattern |
| 11.6 Pure functions | Utility Design | `shared/utils.py` |
| 11.7 Shared models | Optional DTOs | `shared/` (if needed) |
| 11.8 No interfaces | Content Rules | Shared constraints |
| 11.9 No repositories | Content Rules | Shared constraints |
| 11.10 Module independence | Dependency Pattern | Architecture |
| **12. Service Statefulness** |
| 12.1 Stateless services | Service Design | All services |
| 12.2 Request-scoped | DI Configuration | `core/dependencies.py` |
| 12.3 No mutable state | Service Pattern | Service implementations |
| 12.4 Per-request creation | DI Lifecycle | FastAPI Depends |
| 12.5 Repo may have state | Repository Design | In-memory store |
| 12.6 Singleton repos | DI Configuration | `@lru_cache` decorators |
| 12.7 No caching | Service Pattern | Stateless design |
| 12.8 State in repo/external | Storage Strategy | Repository layer |
| 12.9 Thread-safe methods | Service Design | Stateless pattern |
| 12.10 Request-scoped DI | DI Configuration | `core/dependencies.py` |
| 12.11 No I/O in constructor | Service Pattern | Constructor design |
| 12.12 Concurrent handling | Thread Safety | Stateless services |
| **13. Data Model Compliance** |
| 13.1 Technician fields | Pydantic Schema | `modules/technicians/schemas.py` |
| 13.2 Job fields | Pydantic Schema | `modules/jobs/schemas.py` |
| 13.3 Assignment fields | Pydantic Schema | `modules/assignments/schemas.py` |
| 13.4 Leave fields | Pydantic Schema | `modules/leaves/schemas.py` |
| 13.5 UUID format | ID Generation | Service layer |
| 13.6 ISO 8601 dates | Date Format | All schemas |
| 13.7 24-hour time | Time Format | Technician schema |
| **14. Error Handling** |
| 14.1 201 Created | HTTP Status | POST endpoints |
| 14.2 200 OK | HTTP Status | GET endpoints |
| 14.3 204 No Content | HTTP Status | DELETE endpoints |
| 14.4 404 Not Found | Error Handling | All modules |
| 14.5 422 Validation | Pydantic | FastAPI automatic |
| 14.6 400/409 Business | Error Handling | Validator/Service |
| 14.7 Error message | Response Format | HTTPException detail |
| **15. Type Safety** |
| 15.1 Pydantic DTOs | Schema Design | `*/schemas.py` files |
| 15.2 API contracts | DTO Pattern | Request/Response models |
| 15.3 Logic independence | Service Design | Service layer |
| 15.4 Service accepts DTOs | Method Signatures | Service methods |
| 15.5 Domain models | Future Enhancement | Design notes |
| 15.6 Type hints | Code Quality | All functions |
| 15.7 Dependency injection | DI Pattern | `core/dependencies.py` |
| 15.8 Validation errors | Pydantic | Automatic validation |
| 15.9 Router conversion | Layer Responsibility | Router layer |
| 15.10 Service independence | Decoupling | Service design |
| **16. In-Memory Store** |
| 16.1 Dict/list storage | Repository Design | All repositories |
| 16.2 Repository contract | Standard Interface | Repository pattern |
| 16.3 No direct references | Service Abstraction | Service layer |
| 16.4 Pre-seeded data | Initialization | `_seed_data()` methods |
| 16.5 UUID generation | Service Layer | Service methods |
| 16.6 Accept pre-generated | Repository Design | `create()` methods |

### Design Coverage Summary

- **Total Requirements**: 16 major requirements with 100+ acceptance criteria
- **Architecture Requirements**: Fully addressed (Req 8-12)
- **Functional Requirements**: Fully addressed (Req 1-7)
- **Quality Requirements**: Fully addressed (Req 13-16)
- **Property-Based Tests**: 4 properties covering critical business logic
- **Microservice Readiness**: Complete extraction strategy defined



## Summary

This design document provides a comprehensive blueprint for implementing the Technician Scheduling Backend as a production-grade modular monolith with clear microservice extraction paths.

### Key Design Achievements

1. **Modular Architecture**: Six self-contained modules (technicians, jobs, assignments, leaves, skills, bff) with clear boundaries and responsibilities

2. **Dependency Injection**: Centralized DI configuration in `core/dependencies.py` enabling loose coupling and easy testing

3. **Interface-Based Contracts**: All inter-module communication through abstract service interfaces, preventing tight coupling

4. **Circular Dependency Prevention**: Strict one-way dependency flow enforced through interface abstraction and DAG structure

5. **Stateless Services**: Request-scoped services with no mutable state, ensuring thread safety and scalability

6. **Assignment Orchestration**: Sophisticated orchestrator pattern with pure validator for complex business rule enforcement

7. **Repository Abstraction**: Standard repository contract enabling future database integration without service layer changes

8. **BFF Aggregation**: Efficient dashboard data loading through single-endpoint aggregation

9. **Property-Based Testing**: Four core properties ensuring correctness of critical business logic

10. **Microservice Readiness**: Complete extraction strategy for AWS ECS Fargate deployment

### Critical Architectural Guarantees (MANDATORY)

**1. Repository Interface Enforcement**
- ✅ ALL repositories MUST implement `RepositoryInterface[T]` from `shared/repository.py`
- ✅ Standard contract: `get_all()`, `get_by_id()`, `create()`, `update()`, `delete()`
- ✅ Validation at startup ensures compliance
- ✅ Enables future database replacement without service layer changes

**2. Transaction Boundary Enforcement**
- ✅ Service layer acts as transaction boundary for multi-step operations
- ✅ All-or-nothing semantics for operations like assignment creation + job status update
- ✅ Current in-memory implementation structured for future database transactions
- ✅ Clear documentation of transaction boundaries in code
- ✅ Saga pattern support for future microservices

**3. DI Instance Safety**
- ✅ ALL services MUST be stateless (no mutable instance variables)
- ✅ Services MUST be idempotent (same inputs → same outputs)
- ✅ Services safe for multiple instantiations per request
- ✅ Repositories MAY hold state (singleton pattern for data store)
- ✅ Validators are pure functions with no state

### Implementation Priorities

**Phase 1: Core Infrastructure (Week 1)**
- Set up project structure and dependencies
- Implement `shared/repository.py` with `RepositoryInterface[T]`
- Implement `core/dependencies.py` with DI configuration and instance safety
- Implement `core/validation.py` for repository contract validation
- Create shared utilities and constants
- Set up testing infrastructure

**Phase 2: Basic Modules (Week 2)**
- Implement Technicians module (read-only)
- Implement Jobs module (read + create)
- Implement Skills module (read-only)
- Implement Leaves module (read + create)
- Add repository seeding

**Phase 3: Assignment Module (Week 3)**
- Implement AssignmentValidator with business rules
- Implement AssignmentService orchestration
- Add assignment creation and deletion
- Implement job status management

**Phase 4: BFF and Integration (Week 4)**
- Implement BFF aggregation service
- Add CORS configuration
- Complete API documentation
- Integration testing

**Phase 5: Testing and Quality (Week 5)**
- Write unit tests for all modules
- Implement property-based tests
- Add integration tests
- Achieve 85%+ code coverage

**Phase 6: Polish and Documentation (Week 6)**
- Add logging and error handling
- Performance optimization
- Security review
- Deployment preparation

### Success Criteria

The implementation will be considered successful when:

- ✅ All 16 requirements are fully implemented
- ✅ All API endpoints return correct responses
- ✅ Assignment validation prevents all invalid assignments
- ✅ Job status updates correctly on assignment changes
- ✅ BFF endpoint aggregates all data efficiently
- ✅ All property-based tests pass (100 iterations each)
- ✅ Code coverage ≥ 85%
- ✅ Type checking passes with mypy
- ✅ No circular dependencies detected
- ✅ Frontend integration works seamlessly
- ✅ API documentation is complete and accurate

### Next Steps

1. **Review this design document** with stakeholders for approval
2. **Set up development environment** with Python 3.11+, FastAPI, and dependencies
3. **Create project structure** following the defined folder layout
4. **Begin Phase 1 implementation** starting with core infrastructure
5. **Establish CI/CD pipeline** for automated testing and deployment

---

## Critical Architecture Compliance Checklist

Before implementation begins, ensure the following architectural guarantees are understood and will be enforced:

### 1. Repository Interface Compliance (MANDATORY)

- [ ] `shared/repository.py` contains `RepositoryInterface[T]` with all 5 methods
- [ ] ALL repository classes inherit from `RepositoryInterface[T]`
- [ ] `TechnicianRepository(RepositoryInterface[TechnicianResponse])`
- [ ] `JobRepository(RepositoryInterface[JobResponse])`
- [ ] `AssignmentRepository(RepositoryInterface[AssignmentResponse])`
- [ ] `LeaveRepository(RepositoryInterface[LeaveResponse])`
- [ ] `SkillRepository(RepositoryInterface[str])` - skills are simple strings
- [ ] `core/validation.py` validates repository contracts at startup
- [ ] Startup validation called in `main.py` `@app.on_event("startup")`
- [ ] All repository examples in design show explicit `RepositoryInterface[T]` inheritance
- [ ] **JobRepository uses standard `update(entity_id, entity)` method (NOT `update_status()`)**
- [ ] **JobRepository does NOT expose business-specific methods**
- [ ] **All repositories implement ONLY the 5 standard interface methods (+ optional query methods)**
- [ ] **Business logic (like status updates) is in service layer, NOT repository layer**

### 2. Transaction Boundary Compliance (CRITICAL)

- [ ] All multi-step operations contained in single service methods
- [ ] Transaction boundaries clearly marked with comments in code
- [ ] Read-only operations (validation, data fetching) performed BEFORE state changes
- [ ] Service methods structured for future database transaction wrapping
- [ ] Assignment creation: create assignment + update job status = single transaction
- [ ] Assignment deletion: delete assignment + check remaining + update status = single transaction
- [ ] Error handling preserves transaction semantics (rollback on failure)
- [ ] Documentation explains current in-memory limitations and future DB strategy
- [ ] Transaction boundary section in design document is comprehensive
- [ ] Examples show both current (in-memory) and future (database) implementations

### 3. DRY Principle Compliance (Eliminate Duplication)

- [ ] `shared/utils.py` contains `check_date_overlap()` utility function
- [ ] `check_date_overlap()` implements overlap logic: `start1 <= end2 and end1 >= start2`
- [ ] `AssignmentValidator._has_overlapping_assignment()` uses `check_date_overlap()`
- [ ] `AssignmentValidator._has_leave_conflict()` uses `check_date_overlap()`
- [ ] NO duplicate overlap logic in validator methods
- [ ] Validator imports `from shared.utils import check_date_overlap`
- [ ] Comments in validator methods reference DRY principle
- [ ] Shared utility is pure function with no side effects

### 4. Dependency Injection Consistency (No Duplicates)

- [ ] ONLY ONE comprehensive DI section exists in design document
- [ ] DI section includes instance safety rules and examples
- [ ] DI section includes stateless service constraints
- [ ] DI section includes request-scoped service behavior
- [ ] NO duplicate or redundant DI code blocks in design
- [ ] `core/dependencies.py` implementation is complete and detailed
- [ ] All service provider functions include instance safety comments
- [ ] Repository providers use `@lru_cache` for singleton pattern
- [ ] Service providers are plain functions (request-scoped)

### 5. General Architecture Compliance

- [ ] Service interfaces at `modules/<module>/interfaces.py`
- [ ] All cross-module dependencies use service interfaces, not concrete implementations
- [ ] Dependency injection centralized in `core/dependencies.py`
- [ ] No circular dependencies (validated by dependency graph)
- [ ] Shared module contains only utilities and constants (no business logic)
- [ ] All services are stateless and request-scoped
- [ ] All repositories are singletons with shared data store

---

**Document Version**: 1.2  
**Last Updated**: 2025-01-30  
**Status**: Ready for Implementation  
**Critical Corrections Applied**: 
- Repository Interface Enforcement
- Transaction Boundaries
- DRY Principle
- DI Consistency
- **JobRepository Contract Compliance (update_status → update)**

