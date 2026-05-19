"""
Custom exception classes for the Technician Scheduling application.
"""


class TechnicianSchedulingException(Exception):
    """Base exception for all application-specific errors."""
    pass


class ValidationException(TechnicianSchedulingException):
    """Raised when business rule validation fails."""
    pass


class ResourceNotFoundException(TechnicianSchedulingException):
    """Raised when a requested resource is not found."""
    pass
