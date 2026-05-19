# Technician Scheduling Backend

Production-grade REST API service for managing technician scheduling, built with FastAPI.

## Overview

This backend service provides APIs for:
- Technician management
- Job management
- Assignment creation with validation
- Leave/unavailability tracking
- Skills management
- Dashboard data aggregation (BFF)

## Architecture

**Modular Monolith** designed for future microservice decomposition:
- Clean separation between modules
- Service interfaces for loose coupling
- Repository pattern for data access abstraction
- Dependency injection for testability
- Stateless, request-scoped services

## Technology Stack

- **Framework**: FastAPI
- **Validation**: Pydantic v2
- **Data Storage**: In-memory (Python dictionaries)
- **Testing**: pytest, hypothesis (property-based testing)
- **Type Checking**: mypy
- **Linting**: ruff

## Installation

1. Create a virtual environment:
```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

2. Install dependencies:
```bash
pip install -r requirements.txt
pip install -r requirements-dev.txt  # For development
```

## Running the Application

```bash
uvicorn main:app --reload
```

The API will be available at `http://localhost:8000`

API documentation: `http://localhost:8000/docs`

## Running Tests

```bash
# Run all tests
pytest

# Run with coverage
pytest --cov=. --cov-report=html

# Run specific test types
pytest tests/unit/
pytest tests/integration/
pytest tests/property/
```

## Project Structure

```
technician-scheduling-backend/
├── core/               # Application configuration and DI
├── shared/             # Common utilities and base classes
├── modules/            # Business modules
│   ├── technicians/
│   ├── jobs/
│   ├── assignments/
│   ├── leaves/
│   ├── skills/
│   └── bff/
├── tests/              # Test suites
└── main.py             # Application entry point
```

## Development

See [ARCHITECTURE.md](ARCHITECTURE.md) for design principles and patterns.

See [CONTRIBUTING.md](CONTRIBUTING.md) for development guidelines.

## License

Proprietary
