"""
BFF (Backend-for-Frontend) Module - Aggregation and composition layer.

This module provides frontend-optimized endpoints by composing data
from multiple domain modules into single, purpose-built responses.

ARCHITECTURAL ROLE:
- Pure aggregation layer — no business logic, no validation
- Calls other modules via service interfaces ONLY
- No direct repository access
- Shapes data for frontend consumption efficiency

DESIGN RATIONALE:
- Reduces frontend round-trips (one request instead of many)
- Decouples frontend from individual domain API shapes
- Enables frontend-specific response shaping without polluting domain services
- Supports future BFF-per-client pattern (mobile BFF, web BFF, etc.)
"""
