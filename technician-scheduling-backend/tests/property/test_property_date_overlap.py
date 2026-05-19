"""
Property-based tests for date range overlap detection.

CORRECTNESS PROPERTY (check_date_overlap):
  Two date ranges [s1, e1] and [s2, e2] overlap iff s1 <= e2 AND e1 >= s2.

This is the standard interval overlap condition. The property tests verify
this holds for all valid date combinations, including edge cases like:
- Adjacent ranges (touching but not overlapping)
- Single-day ranges
- Identical ranges
- One range fully contained in another

Uses Hypothesis for property-based testing (100 iterations by default).
"""

from datetime import date, timedelta

from hypothesis import given, settings, assume
from hypothesis import strategies as st
from hypothesis.strategies import composite

from shared.utils import check_date_overlap


# ---------------------------------------------------------------------------
# Date strategies
# ---------------------------------------------------------------------------

# Generate dates in a reasonable range to avoid edge cases with very old/future dates
_BASE_DATE = date(2020, 1, 1)
_DATE_OFFSETS = st.integers(min_value=0, max_value=3650)  # ~10 years


@composite
def date_range(draw) -> tuple[str, str]:
    """Generate a valid date range (start <= end) as ISO strings."""
    start_offset = draw(_DATE_OFFSETS)
    duration = draw(st.integers(min_value=0, max_value=365))
    start = _BASE_DATE + timedelta(days=start_offset)
    end = start + timedelta(days=duration)
    return start.isoformat(), end.isoformat()


# ---------------------------------------------------------------------------
# Core overlap property
# ---------------------------------------------------------------------------

@settings(max_examples=100)
@given(range1=date_range(), range2=date_range())
def test_overlap_matches_mathematical_definition(range1, range2):
    """
    PROPERTY: check_date_overlap(s1, e1, s2, e2) == (s1 <= e2 AND e1 >= s2)

    The implementation must match the standard interval overlap formula
    for all valid date range pairs.
    """
    s1, e1 = range1
    s2, e2 = range2

    result = check_date_overlap(s1, e1, s2, e2)

    # Reference implementation using date objects
    d_s1 = date.fromisoformat(s1)
    d_e1 = date.fromisoformat(e1)
    d_s2 = date.fromisoformat(s2)
    d_e2 = date.fromisoformat(e2)
    expected = d_s1 <= d_e2 and d_e1 >= d_s2

    assert result == expected, (
        f"check_date_overlap({s1!r}, {e1!r}, {s2!r}, {e2!r}) = {result}, "
        f"expected {expected}"
    )


# ---------------------------------------------------------------------------
# Symmetry property
# ---------------------------------------------------------------------------

@settings(max_examples=100)
@given(range1=date_range(), range2=date_range())
def test_overlap_is_symmetric(range1, range2):
    """
    PROPERTY: check_date_overlap(A, B) == check_date_overlap(B, A)

    Overlap is a symmetric relation — order of the two ranges must not matter.
    """
    s1, e1 = range1
    s2, e2 = range2

    assert check_date_overlap(s1, e1, s2, e2) == check_date_overlap(s2, e2, s1, e1)


# ---------------------------------------------------------------------------
# Non-overlap: disjoint ranges
# ---------------------------------------------------------------------------

@settings(max_examples=100)
@given(
    start1=_DATE_OFFSETS,
    duration1=st.integers(min_value=0, max_value=180),
    gap=st.integers(min_value=1, max_value=30),
    duration2=st.integers(min_value=0, max_value=180),
)
def test_disjoint_ranges_never_overlap(start1, duration1, gap, duration2):
    """
    PROPERTY: If range2 starts strictly after range1 ends, they never overlap.

    Constructs: [s1, e1] then [e1 + gap, e1 + gap + duration2]
    where gap >= 1 guarantees no adjacency.
    """
    s1 = _BASE_DATE + timedelta(days=start1)
    e1 = s1 + timedelta(days=duration1)
    s2 = e1 + timedelta(days=gap)
    e2 = s2 + timedelta(days=duration2)

    result = check_date_overlap(s1.isoformat(), e1.isoformat(), s2.isoformat(), e2.isoformat())

    assert result is False, (
        f"Disjoint ranges [{s1}, {e1}] and [{s2}, {e2}] should not overlap"
    )


# ---------------------------------------------------------------------------
# Overlap: contained range
# ---------------------------------------------------------------------------

@settings(max_examples=100)
@given(
    outer_start=_DATE_OFFSETS,
    outer_duration=st.integers(min_value=2, max_value=365),
    inner_offset=st.integers(min_value=0, max_value=1),
)
def test_contained_range_always_overlaps(outer_start, outer_duration, inner_offset):
    """
    PROPERTY: A range fully contained within another always overlaps.

    Constructs inner range strictly inside outer range.
    """
    assume(outer_duration >= 2)

    outer_s = _BASE_DATE + timedelta(days=outer_start)
    outer_e = outer_s + timedelta(days=outer_duration)

    # Inner range: starts at outer_s + inner_offset, ends before outer_e
    inner_s = outer_s + timedelta(days=inner_offset)
    inner_e = outer_e - timedelta(days=1)

    assume(inner_s <= inner_e)

    result = check_date_overlap(
        outer_s.isoformat(), outer_e.isoformat(),
        inner_s.isoformat(), inner_e.isoformat(),
    )

    assert result is True, (
        f"Contained range [{inner_s}, {inner_e}] inside [{outer_s}, {outer_e}] "
        f"should overlap"
    )


# ---------------------------------------------------------------------------
# Single-day range (point) overlap
# ---------------------------------------------------------------------------

@settings(max_examples=100)
@given(
    range_start=_DATE_OFFSETS,
    range_duration=st.integers(min_value=0, max_value=365),
    point_offset=st.integers(min_value=0, max_value=365),
)
def test_single_day_range_overlaps_iff_within_range(
    range_start, range_duration, point_offset
):
    """
    PROPERTY: A single-day range [d, d] overlaps [s, e] iff s <= d <= e.

    This is the key property used by the leave conflict check:
    assignment date is treated as a single-day range.
    """
    range_s = _BASE_DATE + timedelta(days=range_start)
    range_e = range_s + timedelta(days=range_duration)
    point = _BASE_DATE + timedelta(days=point_offset)

    result = check_date_overlap(
        range_s.isoformat(), range_e.isoformat(),
        point.isoformat(), point.isoformat(),
    )

    expected = range_s <= point <= range_e

    assert result == expected, (
        f"Point {point} in range [{range_s}, {range_e}]: "
        f"expected {expected}, got {result}"
    )
