"""
Application-wide constants.

These constants define valid values for various entity fields.
"""

from typing import List

# Job Types
JOB_TYPES: List[str] = [
    "Maintenance",
    "Inspection",
    "Repair"
]

# Job Statuses
JOB_STATUSES: List[str] = [
    "Assigned",
    "Unassigned"
]

# Leave Types
LEAVE_TYPES: List[str] = [
    "Leave",
    "Training",
    "Blocked"
]

# Date and Time Formats
DATE_FORMAT: str = "%Y-%m-%d"  # ISO 8601 format
TIME_FORMAT: str = "%H:%M"     # 24-hour format

# Available Skills
AVAILABLE_SKILLS: List[str] = [
    "Solar O&M",
    "Inverter Maintenance",
    "Electrical L2",
    "Wind Turbine",
    "HV Switching",
    "SCADA",
    "Civil Works",
    "Battery Storage",
    "Grid Integration"
]
