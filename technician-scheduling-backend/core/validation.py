"""
Architecture validation utilities.

These functions validate that the implementation adheres to architectural constraints.
"""

from typing import List
import inspect


def validate_repository_contracts() -> List[str]:
    """
    Validate that all repository implementations follow the RepositoryInterface contract.
    
    This function should be called at application startup to ensure:
    - All repositories implement RepositoryInterface[T]
    - All required methods are present
    - No circular dependencies exist
    
    Returns:
        List[str]: List of validation errors (empty if all valid)
    """
    errors: List[str] = []
    
    # TODO: Implement validation logic once all repositories are created
    # This will be populated as modules are implemented
    
    return errors


def validate_service_statefulness() -> List[str]:
    """
    Validate that all service implementations are stateless.
    
    Checks:
    - Services have no mutable instance variables (except injected dependencies)
    - Services don't maintain session state
    
    Returns:
        List[str]: List of validation errors (empty if all valid)
    """
    errors: List[str] = []
    
    # TODO: Implement validation logic once all services are created
    
    return errors
