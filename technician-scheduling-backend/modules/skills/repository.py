"""
Skill Repository - Data access layer for skill records.

LIFECYCLE:
- Repository expected to be singleton-scoped via dependency injection (@lru_cache)
- Constructor called once at application startup
- In-memory store maintained for application lifetime

STATE PROTECTION:
- All methods return copies using model_copy() to prevent external mutations
- Protects repository state integrity
"""

from typing import List, Optional, Dict
from shared.repository import RepositoryInterface
from modules.skills.schemas import SkillResponse


class SkillRepository(RepositoryInterface[SkillResponse]):
    """
    Data access layer for skill records.
    
    MANDATORY: Implements RepositoryInterface[SkillResponse]
    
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
        self._store: Dict[str, SkillResponse] = {}
        self._seed_data()
    
    def get_all(self) -> List[SkillResponse]:
        """
        Retrieve all skills.
        
        STATE PROTECTION: Returns copies to prevent external mutations.
        
        Returns:
            List[SkillResponse]: List of all skill records (copies)
        """
        return [skill.model_copy() for skill in self._store.values()]
    
    def get_by_id(self, skill_id: str) -> Optional[SkillResponse]:
        """
        Retrieve a skill by ID.
        
        STATE PROTECTION: Returns a copy to prevent external mutations.
        
        Args:
            skill_id: UUID string identifier
            
        Returns:
            Optional[SkillResponse]: Skill if found (copy), None otherwise
        """
        skill = self._store.get(skill_id)
        return skill.model_copy() if skill else None
    
    def create(self, skill: SkillResponse) -> SkillResponse:
        """
        Create a new skill.
        
        STATE PROTECTION: Stores and returns a copy.
        
        Args:
            skill: Skill record to create
            
        Returns:
            SkillResponse: The created skill (copy)
        """
        self._store[skill.id] = skill.model_copy()
        return skill.model_copy()
    
    def update(self, skill_id: str, skill: SkillResponse) -> Optional[SkillResponse]:
        """
        Update an existing skill.
        
        STATE PROTECTION: Stores and returns a copy.
        
        Args:
            skill_id: UUID string identifier
            skill: Updated skill record
            
        Returns:
            Optional[SkillResponse]: Updated skill if found (copy), None otherwise
        """
        if skill_id in self._store:
            self._store[skill_id] = skill.model_copy()
            return skill.model_copy()
        return None
    
    def delete(self, skill_id: str) -> bool:
        """
        Delete a skill.
        
        Args:
            skill_id: UUID string identifier
            
        Returns:
            bool: True if deleted, False if not found
        """
        if skill_id in self._store:
            del self._store[skill_id]
            return True
        return False
    
    def _seed_data(self):
        """
        Pre-populate store with 15+ renewable energy skills.
        
        SEEDING STRATEGY:
        - Covers major renewable energy categories
        - Solar, Wind, Electrical, Battery, Grid, Safety, SCADA
        - Realistic skill names used in the industry
        - All skills active by default
        """
        seed_skills = [
            SkillResponse(
                id="skill-001",
                name="Solar O&M",
                category="Solar",
                description="Solar panel operations and maintenance",
                active=True
            ),
            SkillResponse(
                id="skill-002",
                name="Inverter Maintenance",
                category="Solar",
                description="Solar inverter installation, maintenance, and troubleshooting",
                active=True
            ),
            SkillResponse(
                id="skill-003",
                name="Electrical L2",
                category="Electrical",
                description="Level 2 electrical work certification",
                active=True
            ),
            SkillResponse(
                id="skill-004",
                name="Wind Turbine",
                category="Wind",
                description="Wind turbine installation and maintenance",
                active=True
            ),
            SkillResponse(
                id="skill-005",
                name="HV Switching",
                category="Electrical",
                description="High voltage switching operations",
                active=True
            ),
            SkillResponse(
                id="skill-006",
                name="SCADA",
                category="Control Systems",
                description="SCADA system operation and monitoring",
                active=True
            ),
            SkillResponse(
                id="skill-007",
                name="Civil Works",
                category="Construction",
                description="Civil engineering and construction work",
                active=True
            ),
            SkillResponse(
                id="skill-008",
                name="Battery Storage",
                category="Energy Storage",
                description="Battery energy storage system installation and maintenance",
                active=True
            ),
            SkillResponse(
                id="skill-009",
                name="Grid Integration",
                category="Grid",
                description="Grid connection and integration expertise",
                active=True
            ),
            SkillResponse(
                id="skill-010",
                name="Safety Compliance",
                category="Safety",
                description="Workplace safety and compliance certification",
                active=True
            ),
            SkillResponse(
                id="skill-011",
                name="PV Installation",
                category="Solar",
                description="Photovoltaic panel installation",
                active=True
            ),
            SkillResponse(
                id="skill-012",
                name="Electrical Testing",
                category="Electrical",
                description="Electrical system testing and commissioning",
                active=True
            ),
            SkillResponse(
                id="skill-013",
                name="Thermal Imaging",
                category="Diagnostics",
                description="Thermal imaging for equipment diagnostics",
                active=True
            ),
            SkillResponse(
                id="skill-014",
                name="Cable Termination",
                category="Electrical",
                description="High and low voltage cable termination",
                active=True
            ),
            SkillResponse(
                id="skill-015",
                name="Emergency Response",
                category="Safety",
                description="Emergency response and first aid certification",
                active=True
            ),
        ]
        
        for skill in seed_skills:
            self._store[skill.id] = skill
