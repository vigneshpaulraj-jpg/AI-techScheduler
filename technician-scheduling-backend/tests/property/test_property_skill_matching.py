"""
Property-based tests for skill matching validation.

CORRECTNESS PROPERTY:
  For any technician skill set T and any job required skill set R:
  - validate() returns valid=True  iff  T ∩ R ≠ ∅  (at least one match)
  - validate() returns valid=False iff  T ∩ R = ∅  (no match)

This property must hold for all possible combinations of skill strings,
including empty sets, single-element sets, and large sets.

Uses Hypothesis for property-based testing (100 iterations by default).
"""

from hypothesis import given, settings
from hypothesis import strategies as st

from modules.assignments.validator import AssignmentValidator
from tests.conftest import (
    make_technician,
    make_job,
    make_assignment_create,
)

# Alphabet for generating realistic-looking skill strings
_SKILL_CHARS = st.text(
    alphabet=st.characters(whitelist_categories=("Lu", "Ll", "Nd"), whitelist_characters=" &"),
    min_size=1,
    max_size=30,
)

_SKILL_LIST = st.lists(_SKILL_CHARS, min_size=0, max_size=10)
_NON_EMPTY_SKILL_LIST = st.lists(_SKILL_CHARS, min_size=1, max_size=10)


@settings(max_examples=100)
@given(
    technician_skills=_SKILL_LIST,
    required_skills=_NON_EMPTY_SKILL_LIST,
)
def test_skill_match_iff_intersection_nonempty(technician_skills, required_skills):
    """
    PROPERTY: validate() is valid iff the skill intersection is non-empty.

    For any technician_skills T and required_skills R:
      valid == (T ∩ R ≠ ∅)
    """
    validator = AssignmentValidator()
    technician = make_technician(skills=technician_skills)
    job = make_job(required_skills=required_skills, status="Pending")
    assignment_data = make_assignment_create()

    result = validator.validate(
        technician=technician,
        job=job,
        assignment_data=assignment_data,
        existing_assignments=[],
        leaves=[],
    )

    has_intersection = bool(set(technician_skills) & set(required_skills))

    if has_intersection:
        assert result.valid is True, (
            f"Expected valid=True when T∩R≠∅. "
            f"T={technician_skills}, R={required_skills}"
        )
    else:
        assert result.valid is False, (
            f"Expected valid=False when T∩R=∅. "
            f"T={technician_skills}, R={required_skills}"
        )
        assert result.error_code == "SKILL_MISMATCH"


@settings(max_examples=100)
@given(shared_skills=_NON_EMPTY_SKILL_LIST)
def test_technician_with_all_required_skills_always_passes(shared_skills):
    """
    PROPERTY: If technician has ALL required skills, validation always passes
    (assuming no other conflicts).
    """
    validator = AssignmentValidator()
    technician = make_technician(skills=shared_skills)
    job = make_job(required_skills=shared_skills, status="Pending")

    result = validator.validate(
        technician=technician,
        job=job,
        assignment_data=make_assignment_create(),
        existing_assignments=[],
        leaves=[],
    )

    assert result.valid is True


@settings(max_examples=100)
@given(
    technician_skills=_NON_EMPTY_SKILL_LIST,
    required_skills=_NON_EMPTY_SKILL_LIST,
)
def test_skill_validation_is_deterministic(technician_skills, required_skills):
    """
    PROPERTY: Calling validate() twice with the same inputs always returns
    the same result (pure function, no side effects).
    """
    validator = AssignmentValidator()
    technician = make_technician(skills=technician_skills)
    job = make_job(required_skills=required_skills, status="Pending")
    assignment_data = make_assignment_create()

    result1 = validator.validate(
        technician=technician,
        job=job,
        assignment_data=assignment_data,
        existing_assignments=[],
        leaves=[],
    )
    result2 = validator.validate(
        technician=technician,
        job=job,
        assignment_data=assignment_data,
        existing_assignments=[],
        leaves=[],
    )

    assert result1.valid == result2.valid
    assert result1.error_code == result2.error_code
