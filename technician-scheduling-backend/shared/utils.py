"""
Shared utility functions.

DRY PRINCIPLE: Common logic is centralized here to avoid duplication across modules.
"""

import uuid
from datetime import datetime
from typing import Optional


def generate_uuid() -> str:
    """
    Generate a new UUID string for entity IDs.
    
    Returns:
        str: UUID4 string
    """
    return str(uuid.uuid4())


def parse_iso_date(date_str: str) -> datetime:
    """
    Parse an ISO 8601 date string (YYYY-MM-DD) to datetime object.
    
    Args:
        date_str: Date string in ISO 8601 format
        
    Returns:
        datetime: Parsed datetime object
        
    Raises:
        ValueError: If date string is invalid
    """
    return datetime.fromisoformat(date_str)


def format_iso_date(date_obj: datetime) -> str:
    """
    Format a datetime object to ISO 8601 date string (YYYY-MM-DD).
    
    Args:
        date_obj: Datetime object
        
    Returns:
        str: Date string in ISO 8601 format
    """
    return date_obj.strftime("%Y-%m-%d")


def check_date_overlap(start1: str, end1: str, start2: str, end2: str) -> bool:
    """
    Check if two date ranges overlap.
    
    DRY PRINCIPLE: This function is used by AssignmentValidator for both:
    - Overlapping assignment detection
    - Leave conflict detection
    
    Overlap Condition: Two date ranges overlap when startA <= endB AND endA >= startB
    
    Args:
        start1: Start date of first range (ISO 8601 format YYYY-MM-DD)
        end1: End date of first range (ISO 8601 format YYYY-MM-DD)
        start2: Start date of second range (ISO 8601 format YYYY-MM-DD)
        end2: End date of second range (ISO 8601 format YYYY-MM-DD)
        
    Returns:
        bool: True if ranges overlap, False otherwise
        
    Examples:
        >>> check_date_overlap("2024-01-01", "2024-01-10", "2024-01-05", "2024-01-15")
        True
        >>> check_date_overlap("2024-01-01", "2024-01-10", "2024-01-11", "2024-01-20")
        False
    """
    date1_start = parse_iso_date(start1)
    date1_end = parse_iso_date(end1)
    date2_start = parse_iso_date(start2)
    date2_end = parse_iso_date(end2)
    
    # Overlap condition: start1 <= end2 AND end1 >= start2
    return date1_start <= date2_end and date1_end >= date2_start
