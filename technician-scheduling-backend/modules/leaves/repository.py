"""
Leave Repository - Data access layer for leave records.

LIFECYCLE:
- Repository expected to be singleton-scoped via dependency injection (@lru_cache)
- Constructor called once at application startup
- In-memory store maintained for application lifetime

STATE PROTECTION:
- All methods return copies using model_copy() to prevent external mutations
- Protects repository state integrity

SEED DATE STRATEGY:
- All leave dates are computed relative to today at startup time.
- Some leaves intentionally overlap seeded assignment dates to keep
  leave-conflict validation testable.
- Leaves span current week, next week, and next month to match the
  visible Gantt window.
"""

import datetime
from typing import List, Optional, Dict
from shared.repository import RepositoryInterface
from modules.leaves.schemas import LeaveResponse


def _d(offset_days: int) -> str:
    """Return an ISO date string offset from today by the given number of days."""
    return (datetime.date.today() + datetime.timedelta(days=offset_days)).isoformat()


class LeaveRepository(RepositoryInterface[LeaveResponse]):
    """
    Data access layer for leave records.
    
    MANDATORY: Implements RepositoryInterface[LeaveResponse]
    
    CONTRACT COMPLIANCE:
    - Implements all 5 standard methods: get_all, get_by_id, create, update, delete
    - Returns copies to prevent state mutations
    - No business logic (pure data access)
    """
    
    def __init__(self):
        """
        Initialize repository with in-memory store.
        
        LIFECYCLE NOTE:
        This constructor is called once when the repository is first created.
        Since repositories are singleton-scoped (@lru_cache in dependencies.py),
        the seeded data is initialized only once per application lifetime.
        """
        self._store: Dict[str, LeaveResponse] = {}
        self._seed_data()
    
    def get_all(self) -> List[LeaveResponse]:
        """
        Retrieve all leave records.
        
        STATE PROTECTION: Returns copies to prevent external mutations.
        
        Returns:
            List[LeaveResponse]: List of all leave records (copies)
        """
        return [leave.model_copy() for leave in self._store.values()]
    
    def get_by_id(self, leave_id: str) -> Optional[LeaveResponse]:
        """
        Retrieve a leave record by ID.
        
        STATE PROTECTION: Returns a copy to prevent external mutations.
        
        Args:
            leave_id: UUID string identifier
            
        Returns:
            Optional[LeaveResponse]: Leave record if found (copy), None otherwise
        """
        leave = self._store.get(leave_id)
        return leave.model_copy() if leave else None
    
    def create(self, leave: LeaveResponse) -> LeaveResponse:
        """
        Create a new leave record.
        
        STATE PROTECTION: Stores and returns a copy.
        
        Args:
            leave: Leave record to create
            
        Returns:
            LeaveResponse: The created leave record (copy)
        """
        self._store[leave.id] = leave.model_copy()
        return leave.model_copy()
    
    def update(self, leave_id: str, leave: LeaveResponse) -> Optional[LeaveResponse]:
        """
        Update an existing leave record.
        
        STATE PROTECTION: Stores and returns a copy.
        
        Args:
            leave_id: UUID string identifier
            leave: Updated leave record
            
        Returns:
            Optional[LeaveResponse]: Updated leave record if found (copy), None otherwise
        """
        if leave_id in self._store:
            self._store[leave_id] = leave.model_copy()
            return leave.model_copy()
        return None
    
    def delete(self, leave_id: str) -> bool:
        """
        Delete a leave record.
        
        Args:
            leave_id: UUID string identifier
            
        Returns:
            bool: True if deleted, False if not found
        """
        if leave_id in self._store:
            del self._store[leave_id]
            return True
        return False
    
    def get_by_technician_id(self, technician_id: str) -> List[LeaveResponse]:
        """
        Get all leave records for a specific technician.
        
        CUSTOM QUERY METHOD: Not part of standard RepositoryInterface.
        This is acceptable for domain-specific queries.
        
        STATE PROTECTION: Returns copies to prevent external mutations.
        
        Args:
            technician_id: UUID string of the technician
            
        Returns:
            List[LeaveResponse]: List of leave records for the technician (copies)
        """
        return [
            leave.model_copy()
            for leave in self._store.values()
            if leave.technicianId == technician_id
        ]
    
    def _seed_data(self):
        """
        Pre-populate store with 15 leave records using dynamic dates.

        DATE STRATEGY:
        All dates are relative to today via _d(offset).

        INTENTIONAL OVERLAPS (for validation test coverage):
        - leave-003: tech-003 blocked on _d(2) — overlaps assign-003 (_d(2))
          → tests LEAVE_CONFLICT detection for new assignments on that day
        - leave-005: tech-005 training on _d(4)–_d(5) — overlaps assign-005 (_d(4))
          → tests LEAVE_CONFLICT detection
        All other leaves are on days with no existing assignments so they
        don't block the seeded assignments from being valid.

        PRESERVED:
        - All leave IDs (leave-001 … leave-015)
        - All technician ID references
        - All leave types (Leave, Training, Blocked)
        - All notes
        """
        seed_leaves = [
            # ── Current week ──────────────────────────────────────────────
            LeaveResponse(
                id="leave-001",
                technicianId="tech-001",
                type="Leave",
                startDate=_d(5),              # after assign-001 (today) — no conflict
                endDate=_d(6),
                notes="Annual leave"
            ),
            LeaveResponse(
                id="leave-002",
                technicianId="tech-002",
                type="Training",
                startDate=_d(5),              # after assign-002 (tomorrow) — no conflict
                endDate=_d(6),
                notes="Solar panel installation training"
            ),
            LeaveResponse(
                id="leave-003",
                technicianId="tech-003",
                type="Blocked",
                startDate=_d(2),              # INTENTIONAL OVERLAP with assign-003 (_d(2))
                endDate=_d(2),                # → leave-conflict validation test
                notes="Equipment maintenance"
            ),
            LeaveResponse(
                id="leave-004",
                technicianId="tech-004",
                type="Leave",
                startDate=_d(18),             # future — no conflict with assign-004 (_d(3))
                endDate=_d(22),
                notes="Vacation"
            ),
            LeaveResponse(
                id="leave-005",
                technicianId="tech-005",
                type="Training",
                startDate=_d(4),              # INTENTIONAL OVERLAP with assign-005 (_d(4))
                endDate=_d(5),                # → leave-conflict validation test
                notes="Safety certification renewal"
            ),
            # ── Next week ─────────────────────────────────────────────────
            LeaveResponse(
                id="leave-006",
                technicianId="tech-006",
                type="Leave",
                startDate=_d(12),             # after assign-006 (_d(7)) — no conflict
                endDate=_d(13),
                notes="Personal leave"
            ),
            LeaveResponse(
                id="leave-007",
                technicianId="tech-007",
                type="Blocked",
                startDate=_d(12),             # after assign-007 (_d(8)) — no conflict
                endDate=_d(13),
                notes="Administrative tasks"
            ),
            LeaveResponse(
                id="leave-008",
                technicianId="tech-008",
                type="Training",
                startDate=_d(25),             # future — no conflict with assign-008 (_d(9))
                endDate=_d(27),
                notes="Advanced inverter maintenance course"
            ),
            LeaveResponse(
                id="leave-009",
                technicianId="tech-009",
                type="Leave",
                startDate=_d(12),             # after assign-009 (_d(10)) — no conflict
                endDate=_d(13),
                notes="Sick leave"
            ),
            LeaveResponse(
                id="leave-010",
                technicianId="tech-010",
                type="Blocked",
                startDate=_d(20),             # future — no conflict with assign-010 (_d(11))
                endDate=_d(21),
                notes="Vehicle maintenance"
            ),
            # ── Next month ────────────────────────────────────────────────
            LeaveResponse(
                id="leave-011",
                technicianId="tech-001",
                type="Training",
                startDate=_d(30),             # future — no conflict with assign-011 (_d(14))
                endDate=_d(30),
                notes="First aid refresher"
            ),
            LeaveResponse(
                id="leave-012",
                technicianId="tech-002",
                type="Leave",
                startDate=_d(35),             # future — no conflict with assign-012 (_d(16))
                endDate=_d(37),
                notes="Family event"
            ),
            LeaveResponse(
                id="leave-013",
                technicianId="tech-003",
                type="Blocked",
                startDate=_d(28),             # future — no conflict with assign-003 (_d(2))
                endDate=_d(29),
                notes="Inventory check"
            ),
            LeaveResponse(
                id="leave-014",
                technicianId="tech-004",
                type="Training",
                startDate=_d(36),             # future — no conflict with assign-004 (_d(3))
                endDate=_d(36),
                notes="SCADA system training"
            ),
            LeaveResponse(
                id="leave-015",
                technicianId="tech-005",
                type="Leave",
                startDate=_d(42),             # future — no conflict with assign-005 (_d(4))
                endDate=_d(44),
                notes="Medical appointment"
            ),
        ]

        for leave in seed_leaves:
            self._store[leave.id] = leave
