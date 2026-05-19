"""
Centralized Dependency Injection Configuration.

ARCHITECTURE PATTERN:
- Repositories: Singleton (@lru_cache) - shared across requests
- Services: Request-scoped (no caching) - new instance per request
- Validators: Singleton (@lru_cache) - stateless, can be shared

INSTANCE SAFETY:
- All services MUST be stateless
- Services MUST NOT maintain mutable state across requests
- FastAPI MAY create multiple service instances per request
- Services MUST be idempotent and thread-safe

This file will be incrementally updated as each module is implemented.
"""

from functools import lru_cache
from fastapi import Depends

# ============================================================================
# IMPORTS SECTION
# ============================================================================
from modules.technicians.repository import TechnicianRepository
from modules.technicians.service import TechnicianService
from modules.technicians.interfaces import TechnicianServiceInterface
from modules.jobs.repository import JobRepository
from modules.jobs.service import JobService
from modules.jobs.interfaces import JobServiceInterface
from modules.leaves.repository import LeaveRepository
from modules.leaves.service import LeaveService
from modules.leaves.interfaces import LeaveServiceInterface
from modules.skills.repository import SkillRepository
from modules.skills.service import SkillService
from modules.skills.interfaces import SkillServiceInterface
from modules.assignments.repository import AssignmentRepository
from modules.assignments.validator import AssignmentValidator
from modules.assignments.service import AssignmentService
from modules.assignments.interfaces import AssignmentServiceInterface
from modules.bff.service import BFFService
from modules.bff.interfaces import BFFServiceInterface

# ============================================================================
# REPOSITORY PROVIDERS (Singleton)
# ============================================================================
# Repositories are singletons because they manage the in-memory data store

@lru_cache()
def get_technician_repository() -> TechnicianRepository:
    """
    Get technician repository instance (singleton).
    
    CONTRACT COMPLIANCE:
    - Repository implements RepositoryInterface[TechnicianResponse]
    - Singleton pattern ensures shared in-memory store
    
    Returns:
        TechnicianRepository: Singleton repository instance
    """
    return TechnicianRepository()


@lru_cache()
def get_job_repository() -> JobRepository:
    """
    Get job repository instance (singleton).
    
    CONTRACT COMPLIANCE:
    - Repository implements RepositoryInterface[JobResponse]
    - Singleton pattern ensures shared in-memory store
    
    Returns:
        JobRepository: Singleton repository instance
    """
    return JobRepository()


@lru_cache()
def get_leave_repository() -> LeaveRepository:
    """
    Get leave repository instance (singleton).
    
    CONTRACT COMPLIANCE:
    - Repository implements RepositoryInterface[LeaveResponse]
    - Singleton pattern ensures shared in-memory store
    
    Returns:
        LeaveRepository: Singleton repository instance
    """
    return LeaveRepository()


@lru_cache()
def get_skill_repository() -> SkillRepository:
    """
    Get skill repository instance (singleton).
    
    CONTRACT COMPLIANCE:
    - Repository implements RepositoryInterface[SkillResponse]
    - Singleton pattern ensures shared in-memory store
    
    Returns:
        SkillRepository: Singleton repository instance
    """
    return SkillRepository()


@lru_cache()
def get_assignment_repository() -> AssignmentRepository:
    """
    Get assignment repository instance (singleton).

    CONTRACT COMPLIANCE:
    - Repository implements RepositoryInterface[AssignmentResponse]
    - Singleton pattern ensures shared in-memory store

    Returns:
        AssignmentRepository: Singleton repository instance
    """
    return AssignmentRepository()


@lru_cache()
def get_assignment_validator() -> AssignmentValidator:
    """
    Get assignment validator instance (singleton).

    RATIONALE:
    - AssignmentValidator is pure and stateless — safe to share across requests
    - Singleton avoids unnecessary object creation per request

    Returns:
        AssignmentValidator: Singleton validator instance
    """
    return AssignmentValidator()


# ============================================================================
# SERVICE PROVIDERS (Request-Scoped)
# ============================================================================
# Services are request-scoped to ensure statelessness and thread safety

def get_technician_service(
    repository: TechnicianRepository = Depends(get_technician_repository)
) -> TechnicianServiceInterface:
    """
    Get technician service instance (request-scoped).
    
    INSTANCE SAFETY:
    - Service is stateless (no mutable state across requests)
    - New instance created per request
    - Safe for concurrent request handling
    
    Args:
        repository: Injected technician repository
        
    Returns:
        TechnicianServiceInterface: Service instance
    """
    return TechnicianService(repository=repository)


def get_job_service(
    repository: JobRepository = Depends(get_job_repository)
) -> JobServiceInterface:
    """
    Get job service instance (request-scoped).
    
    INSTANCE SAFETY:
    - Service is stateless (no mutable state across requests)
    - New instance created per request
    - Safe for concurrent request handling
    
    Args:
        repository: Injected job repository
        
    Returns:
        JobServiceInterface: Service instance
    """
    return JobService(repository=repository)


def get_leave_service(
    repository: LeaveRepository = Depends(get_leave_repository)
) -> LeaveServiceInterface:
    """
    Get leave service instance (request-scoped).
    
    INSTANCE SAFETY:
    - Service is stateless (no mutable state across requests)
    - New instance created per request
    - Safe for concurrent request handling
    
    Args:
        repository: Injected leave repository
        
    Returns:
        LeaveServiceInterface: Service instance
    """
    return LeaveService(repository=repository)


def get_skill_service(
    repository: SkillRepository = Depends(get_skill_repository)
) -> SkillServiceInterface:
    """
    Get skill service instance (request-scoped).
    
    INSTANCE SAFETY:
    - Service is stateless (no mutable state across requests)
    - New instance created per request
    - Safe for concurrent request handling
    
    Args:
        repository: Injected skill repository
        
    Returns:
        SkillServiceInterface: Service instance
    """
    return SkillService(repository=repository)


def get_assignment_service(
    repository: AssignmentRepository = Depends(get_assignment_repository),
    validator: AssignmentValidator = Depends(get_assignment_validator),
    technician_service: TechnicianServiceInterface = Depends(get_technician_service),
    job_service: JobServiceInterface = Depends(get_job_service),
    leave_service: LeaveServiceInterface = Depends(get_leave_service),
) -> AssignmentServiceInterface:
    """
    Get assignment service instance (request-scoped).

    CROSS-MODULE WIRING:
    - Injects service interfaces for technicians, jobs, and leaves
    - AssignmentService depends on interfaces, never concrete implementations
    - Validator is singleton (stateless); all others are request-scoped

    INSTANCE SAFETY:
    - Service is stateless (no mutable state across requests)
    - New instance created per request
    - Safe for concurrent request handling

    Args:
        repository: Injected assignment repository (singleton)
        validator: Injected assignment validator (singleton)
        technician_service: Injected technician service interface
        job_service: Injected job service interface
        leave_service: Injected leave service interface

    Returns:
        AssignmentServiceInterface: Service instance
    """
    return AssignmentService(
        repository=repository,
        validator=validator,
        technician_service=technician_service,
        job_service=job_service,
        leave_service=leave_service,
    )


def get_bff_service(
    technician_service: TechnicianServiceInterface = Depends(get_technician_service),
    job_service: JobServiceInterface = Depends(get_job_service),
    assignment_service: AssignmentServiceInterface = Depends(get_assignment_service),
    leave_service: LeaveServiceInterface = Depends(get_leave_service),
    skill_service: SkillServiceInterface = Depends(get_skill_service),
) -> BFFServiceInterface:
    """
    Get BFF service instance (request-scoped).

    AGGREGATION WIRING:
    - Injects all domain service interfaces
    - BFFService depends on interfaces, never concrete implementations
    - No repositories — BFF accesses data only through service layer

    INSTANCE SAFETY:
    - Service is stateless (no mutable state across requests)
    - New instance created per request
    - Safe for concurrent request handling

    Args:
        technician_service: Injected technician service interface
        job_service: Injected job service interface
        assignment_service: Injected assignment service interface
        leave_service: Injected leave service interface
        skill_service: Injected skill service interface

    Returns:
        BFFServiceInterface: Service instance
    """
    return BFFService(
        technician_service=technician_service,
        job_service=job_service,
        assignment_service=assignment_service,
        leave_service=leave_service,
        skill_service=skill_service,
    )


# ============================================================================
# VALIDATOR PROVIDERS (Singleton)
# ============================================================================
# Validators are stateless and can be safely shared across requests
