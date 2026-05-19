# Requirements Document

## Introduction

This document specifies the requirements for a production-grade Technician Scheduling Platform backend service. The system provides REST APIs for managing technicians, jobs, assignments, leave/unavailability, skills, and dashboard aggregation. The backend uses in-memory data storage and follows a modular monolith architecture designed for future microservice decomposition.

## Glossary

- **API_Service**: The FastAPI backend service that handles HTTP requests
- **Assignment_Service**: The orchestrator component responsible for creating and managing job assignments
- **Assignment_Validator**: A pure, stateless component that validates assignment business rules
- **Technician_Repository**: The data access layer for technician records
- **Job_Repository**: The data access layer for job records
- **Assignment_Repository**: The data access layer for assignment records
- **Leave_Repository**: The data access layer for leave/unavailability records
- **Skill_Repository**: The data access layer for skill records
- **BFF_Service**: Backend-for-Frontend service that aggregates data for the UI (no business logic)
- **In_Memory_Store**: Python dictionary-based data storage mechanism
- **Module**: A self-contained functional unit following router → service → repository pattern
- **Overlap_Condition**: Two date ranges overlap when startA <= endB AND endA >= startB
- **UUID**: Universally Unique Identifier string format for all entity IDs
- **Repository_Contract**: Standard interface including get_all, get_by_id, create, update, delete methods
- **Service_Interface**: An abstract contract defining all public methods a service exposes, with no implementation logic
- **Dependency_Injection**: A pattern where dependencies are provided to a component rather than created by it
- **Circular_Dependency**: A prohibited pattern where Module A depends on Module B and Module B depends on Module A
- **Stateless_Service**: A service that does not maintain mutable state across requests; each request is independent
- **Request_Scoped**: A service instance that is created per request and destroyed after the request completes
- **DTO**: Data Transfer Object - Pydantic models used for API request/response schemas
- **Domain_Model**: Internal business entities that may differ from API schemas (optional future enhancement)

## Requirements

### Requirement 1: Technician Management

**User Story:** As a scheduling manager, I want to retrieve technician information, so that I can view available resources and their capabilities.

#### Acceptance Criteria

1. WHEN a GET request is made to /technicians, THE API_Service SHALL return a list of all technicians with their id, name, region, employmentType, skills, status, shiftStart, and shiftEnd
2. WHEN a GET request is made to /technicians/{id}, THE API_Service SHALL return the technician record matching the provided id
3. IF a technician id does not exist, THEN THE API_Service SHALL return HTTP 404 with an error message
4. THE Technician_Repository SHALL store at least 15 pre-seeded technician records in the In_Memory_Store
5. FOR ALL technician records, the skills field SHALL contain an array of skill names from the predefined skill list

### Requirement 2: Job Management

**User Story:** As a scheduling manager, I want to create and retrieve job records, so that I can manage work orders that need technician assignments.

#### Acceptance Criteria

1. WHEN a GET request is made to /jobs, THE API_Service SHALL return a list of all jobs with their id, title, type, site, requiredSkills, startDate, endDate, effortDays, and status
2. WHEN a POST request is made to /jobs with valid job data, THE API_Service SHALL create a new job record and return HTTP 201 with the created job
3. IF job data is invalid or missing required fields, THEN THE API_Service SHALL return HTTP 422 with validation error details
4. THE Job_Repository SHALL store at least 20 pre-seeded job records in the In_Memory_Store
5. FOR ALL job records, the type field SHALL be one of: Maintenance, Inspection, or Repair
6. FOR ALL job records, the status field SHALL be one of: Assigned or Unassigned

### Requirement 3: Assignment Creation with Validation

**User Story:** As a scheduling manager, I want to assign technicians to jobs with automatic validation, so that I can prevent scheduling conflicts and ensure technicians have required skills.

#### Acceptance Criteria

1. WHEN a POST request is made to /assignments with valid assignment data, THE Assignment_Service SHALL create a new assignment and return HTTP 201 with the created assignment
2. THE Assignment_Service SHALL generate a UUID string for the assignment id
3. THE Assignment_Service SHALL delegate validation logic to the Assignment_Validator
4. THE Assignment_Validator SHALL be a pure, stateless component with no direct data access
5. WHEN creating an assignment, THE Assignment_Validator SHALL verify the technician has at least one skill from the job's requiredSkills list
6. IF the technician lacks required skills, THEN THE API_Service SHALL return HTTP 400 with error message "Technician does not have required skills"
7. WHEN creating an assignment, THE Assignment_Validator SHALL check for overlapping assignments using the Overlap_Condition
8. IF an overlapping assignment exists, THEN THE API_Service SHALL return HTTP 409 with error message "Technician has overlapping assignment"
9. WHEN creating an assignment, THE Assignment_Validator SHALL check if the technician has leave during the assignment period using the Overlap_Condition
10. IF the technician is on leave during the assignment period, THEN THE API_Service SHALL return HTTP 409 with error message "Technician is on leave during this period"
11. FOR ALL date comparisons, THE Assignment_Validator SHALL use datetime objects internally
12. FOR ALL valid assignments, the Assignment_Service SHALL update the job status to "Assigned"
13. THE Assignment_Service SHALL retrieve technician data by depending on the TechnicianServiceInterface
14. THE Assignment_Service SHALL retrieve job data by depending on the JobServiceInterface
15. THE Assignment_Service SHALL retrieve leave data by depending on the LeaveServiceInterface
16. THE Assignment_Service SHALL NOT directly access any repository layer outside its own module
17. THE Assignment_Service SHALL NOT import concrete service implementations from other modules

### Requirement 4: Assignment Retrieval and Deletion

**User Story:** As a scheduling manager, I want to view and remove assignments, so that I can manage technician schedules and handle reassignments.

#### Acceptance Criteria

1. WHEN a GET request is made to /assignments, THE API_Service SHALL return a list of all assignments with their id, jobId, technicianId, startDate, and endDate
2. WHEN a DELETE request is made to /assignments/{id}, THE Assignment_Service SHALL remove the assignment and return HTTP 204
3. IF an assignment id does not exist, THEN THE API_Service SHALL return HTTP 404 with an error message
4. WHEN an assignment is deleted, THE Assignment_Service SHALL check if the job has any remaining assignments
5. IF the job has zero remaining assignments, THEN THE Assignment_Service SHALL update the job status to "Unassigned"
6. IF the job has one or more remaining assignments, THEN THE Assignment_Service SHALL keep the job status as "Assigned"
7. THE Assignment_Service SHALL update job status by depending on the JobServiceInterface
8. THE Assignment_Repository SHALL store at least 10 pre-seeded assignment records in the In_Memory_Store

### Requirement 5: Leave and Unavailability Management

**User Story:** As a scheduling manager, I want to record technician leave and unavailability, so that I can prevent assignments during these periods.

#### Acceptance Criteria

1. WHEN a GET request is made to /leaves, THE API_Service SHALL return a list of all leave records with their id, technicianId, type, startDate, endDate, and notes
2. WHEN a POST request is made to /leaves with valid leave data, THE API_Service SHALL create a new leave record and return HTTP 201 with the created leave
3. IF leave data is invalid or missing required fields, THEN THE API_Service SHALL return HTTP 422 with validation error details
4. FOR ALL leave records, the type field SHALL be one of: Leave, Training, or Blocked
5. THE Leave_Repository SHALL store at least 15 pre-seeded leave records in the In_Memory_Store

### Requirement 6: Skills Management

**User Story:** As a scheduling manager, I want to retrieve the list of available skills, so that I can understand technician capabilities and job requirements.

#### Acceptance Criteria

1. WHEN a GET request is made to /skills, THE API_Service SHALL return a list of all available skill names
2. THE Skill_Repository SHALL provide at least 7 predefined skills including: Solar O&M, Inverter Maintenance, Electrical L2, Wind Turbine, HV Switching, SCADA, and Civil Works

### Requirement 7: BFF Dashboard Aggregation

**User Story:** As a frontend application, I want to retrieve all scheduling data in a single request, so that I can efficiently load the dashboard view.

#### Acceptance Criteria

1. WHEN a GET request is made to /bff/dashboard, THE BFF_Service SHALL return an aggregated response containing technicians, jobs, assignments, and leaves arrays
2. THE BFF_Service SHALL retrieve technician data by depending on the TechnicianServiceInterface
3. THE BFF_Service SHALL retrieve job data by depending on the JobServiceInterface
4. THE BFF_Service SHALL retrieve assignment data by depending on the AssignmentServiceInterface
5. THE BFF_Service SHALL retrieve leave data by depending on the LeaveServiceInterface
6. THE BFF_Service SHALL NOT directly access any repository layer
7. THE BFF_Service SHALL NOT contain any business logic or data transformation beyond aggregation
8. THE BFF_Service SHALL only aggregate and return data from other service layers
9. THE BFF_Service SHALL NOT import concrete service implementations from other modules

### Requirement 8: Modular Architecture

**User Story:** As a developer, I want the backend to follow a modular monolith design, so that modules can be extracted into independent microservices in the future.

#### Acceptance Criteria

1. THE API_Service SHALL organize code into separate modules for technicians, jobs, assignments, leaves, skills, and bff
2. FOR ALL modules, the structure SHALL follow the pattern: router → service → repository
3. THE router layer SHALL handle HTTP endpoints and request/response formatting
4. THE service layer SHALL contain business logic and orchestration
5. THE repository layer SHALL handle data access to the In_Memory_Store
6. WHEN one module needs data from another module, THE requesting module SHALL call the target module's service layer
7. THE API_Service SHALL NOT allow direct repository access between modules
8. FOR ALL modules, the design SHALL support independent deployment as separate services in the future
9. THE API_Service SHALL NOT use shared global state across modules
10. THE API_Service SHALL NOT create tight coupling between modules through direct imports of internal components

### Requirement 9: Service Interface and Dependency Injection

**User Story:** As a developer, I want all services to expose clear interfaces and use dependency injection, so that modules remain loosely coupled and testable.

#### Acceptance Criteria

1. FOR ALL modules with service layers, THE module SHALL define a Service_Interface that declares all public methods
2. THE Service_Interface SHALL NOT contain any implementation logic
3. THE Service_Interface SHALL use Python's ABC (Abstract Base Class) or Protocol for interface definition
4. FOR ALL service interfaces, THE interface file SHALL be located at modules/<module_name>/interfaces.py
5. THE technicians module SHALL define its interface at modules/technicians/interfaces.py
6. THE jobs module SHALL define its interface at modules/jobs/interfaces.py
7. THE assignments module SHALL define its interface at modules/assignments/interfaces.py
8. THE leaves module SHALL define its interface at modules/leaves/interfaces.py
9. THE skills module SHALL define its interface at modules/skills/interfaces.py
10. FOR ALL service implementations, THE concrete service class SHALL implement its corresponding Service_Interface
11. WHEN a module depends on another module's service, THE dependent module SHALL import and depend on the Service_Interface, NOT the concrete implementation
12. THE API_Service SHALL NOT allow direct imports of concrete service implementations across module boundaries
13. THE API_Service SHALL provide a centralized dependency injection configuration in core/dependencies.py
14. FOR ALL router endpoints, THE API_Service SHALL inject service dependencies using FastAPI's Depends mechanism
15. FOR ALL service classes that depend on other services, THE API_Service SHALL use constructor injection to provide dependencies
16. THE core/dependencies.py module SHALL wire concrete service implementations to their interfaces
17. NO service class SHALL instantiate another service directly using constructors
18. THE dependency injection design SHALL enable easy replacement of implementations for testing purposes

### Requirement 10: Circular Dependency Prevention

**User Story:** As a developer, I want the architecture to prevent circular dependencies, so that modules can be independently deployed and maintained.

#### Acceptance Criteria

1. THE API_Service SHALL enforce a one-way dependency flow: Router → Service Interface → Service Implementation → Repository
2. THE API_Service SHALL NOT allow Circular_Dependency patterns between modules
3. WHEN Module A depends on Module B, THE system SHALL ensure Module B does NOT depend on Module A
4. FOR ALL inter-module communication, THE dependency direction SHALL flow through Service_Interface contracts only
5. THE repository layer SHALL NOT have dependencies on the service layer
6. THE service layer SHALL NOT have reverse dependencies on the router layer
7. FOR ALL module dependencies, THE import graph SHALL form a directed acyclic graph (DAG)
8. THE API_Service SHALL use Service_Interface abstractions to break potential circular dependencies
9. IF a bidirectional relationship is needed, THE API_Service SHALL use event-based communication or callback patterns instead of direct dependencies
10. THE dependency injection configuration SHALL validate that no circular dependencies exist at application startup

### Requirement 11: Shared Module Constraints

**User Story:** As a developer, I want the shared module to contain only utilities and constants, so that it does not introduce coupling between business modules.

#### Acceptance Criteria

1. THE API_Service SHALL provide a /shared module for common utilities and constants
2. THE /shared module SHALL contain only: common utilities, shared data models (if absolutely necessary), and constants
3. THE /shared module SHALL NOT contain any business logic
4. THE /shared module SHALL NOT depend on any business module (technicians, jobs, assignments, leaves, skills, bff)
5. THE /shared module SHALL NOT introduce coupling between business modules
6. FOR ALL utilities in /shared, THE utilities SHALL be pure functions or stateless helpers
7. IF shared data models are needed, THE /shared module MAY contain Pydantic models or data classes that represent common structures
8. THE /shared module SHALL NOT contain any service interfaces or service implementations
9. THE /shared module SHALL NOT contain any repository implementations
10. FOR ALL business modules, THE modules MAY depend on /shared utilities without violating module independence

### Requirement 12: Service Statefulness and Lifecycle

**User Story:** As a developer, I want services to be stateless and request-scoped, so that the application is thread-safe and scalable.

#### Acceptance Criteria

1. FOR ALL service implementations, THE services SHALL be Stateless_Service by default
2. FOR ALL service implementations, THE services SHALL be Request_Scoped by default
3. THE service layer SHALL NOT maintain mutable state across requests
4. FOR ALL service instances, THE instance SHALL be created per request and destroyed after the request completes
5. THE repository layer MAY maintain in-memory state for data storage purposes
6. FOR ALL repositories, THE In_Memory_Store MAY be shared across requests as a singleton
7. THE service layer SHALL NOT cache data or maintain session state
8. IF state is needed, THE state SHALL be stored in the repository layer or external storage
9. FOR ALL service methods, THE methods SHALL be thread-safe and reentrant
10. THE dependency injection configuration SHALL ensure services are request-scoped, not singleton-scoped
11. FOR ALL service constructors, THE constructors SHALL NOT perform I/O operations or expensive initialization
12. THE API_Service SHALL support concurrent request handling without race conditions in the service layer

### Requirement 13: Data Model Compliance

**User Story:** As a frontend developer, I want the backend to match the frontend data contracts exactly, so that integration works without transformation logic.

#### Acceptance Criteria

1. FOR ALL technician responses, THE API_Service SHALL include fields: id, name, region, employmentType, skills (array), status, shiftStart, shiftEnd
2. FOR ALL job responses, THE API_Service SHALL include fields: id, title, type, site, requiredSkills (array), startDate, endDate, effortDays, status
3. FOR ALL assignment responses, THE API_Service SHALL include fields: id, jobId, technicianId, startDate, endDate
4. FOR ALL leave responses, THE API_Service SHALL include fields: id, technicianId, type, startDate, endDate, notes (optional)
5. FOR ALL entity IDs, THE API_Service SHALL use UUID string format
6. FOR ALL date fields, THE API_Service SHALL use ISO 8601 date format (YYYY-MM-DD)
7. FOR ALL time fields, THE API_Service SHALL use 24-hour format (HH:MM)

### Requirement 14: Error Handling and HTTP Conventions

**User Story:** As a frontend developer, I want consistent error responses and proper HTTP status codes, so that I can handle errors predictably.

#### Acceptance Criteria

1. WHEN a resource is successfully created, THE API_Service SHALL return HTTP 201 with the created resource
2. WHEN a resource is successfully retrieved, THE API_Service SHALL return HTTP 200 with the resource data
3. WHEN a resource is successfully deleted, THE API_Service SHALL return HTTP 204 with no content
4. WHEN a resource is not found, THE API_Service SHALL return HTTP 404 with an error message
5. WHEN request data fails validation, THE API_Service SHALL return HTTP 422 with validation error details
6. WHEN a business rule is violated, THE API_Service SHALL return HTTP 400 or HTTP 409 with a descriptive error message
7. FOR ALL error responses, THE API_Service SHALL include a message field describing the error

### Requirement 15: Type Safety and Code Quality

**User Story:** As a developer, I want the codebase to use type hints and validation, so that errors are caught early and code is maintainable.

#### Acceptance Criteria

1. THE API_Service SHALL use Pydantic models as DTO for all API request and response schemas
2. FOR ALL API endpoints, THE Pydantic models SHALL serve as the contract between client and server
3. THE business logic layer SHOULD NOT depend directly on request/response schemas
4. FOR ALL service layer methods, THE methods MAY accept and return Pydantic models or primitive types
5. IF needed in future, THE API_Service MAY introduce Domain_Model entities to separate internal business logic from API contracts
6. FOR ALL Python functions and methods, THE API_Service SHALL include type hints for parameters and return values
7. THE API_Service SHALL use dependency injection for service and repository instances
8. FOR ALL validation errors, THE Pydantic models SHALL provide descriptive error messages
9. THE router layer SHALL be responsible for converting between API schemas (DTOs) and any internal representations
10. THE service layer SHALL remain independent of API schema changes where possible

### Requirement 16: In-Memory Data Store Design

**User Story:** As a developer, I want the data storage layer to be abstract and replaceable, so that a database can be integrated later without changing business logic.

#### Acceptance Criteria

1. THE repository layer SHALL use Python dictionaries or lists as the In_Memory_Store
2. FOR ALL repository classes, THE interface SHALL implement the Repository_Contract methods: get_all, get_by_id, create, update, delete
3. THE service layer SHALL NOT contain any direct references to the In_Memory_Store implementation
4. THE In_Memory_Store SHALL be initialized with pre-seeded data on application startup
5. FOR ALL entity creation operations, THE service layer SHALL generate UUID strings for entity IDs
6. THE repository layer SHALL accept pre-generated IDs from the service layer
