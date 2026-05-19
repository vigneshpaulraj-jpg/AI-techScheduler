"""
FastAPI Application Entry Point.

This module initializes the FastAPI application and registers all routers.
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from core.config import settings
from core.validation import validate_repository_contracts
from modules.technicians.router import router as technicians_router
from modules.jobs.router import router as jobs_router
from modules.leaves.router import router as leaves_router
from modules.skills.router import router as skills_router
from modules.assignments.router import router as assignments_router
from modules.bff.router import router as bff_router

# Initialize FastAPI application
app = FastAPI(
    title=settings.app_name,
    description="Production-grade REST API for technician scheduling management",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(technicians_router)
app.include_router(jobs_router)
app.include_router(leaves_router)
app.include_router(skills_router)
app.include_router(assignments_router)
app.include_router(bff_router)


@app.get("/", tags=["root"])
def read_root():
    """
    Root endpoint - API information.
    
    Returns:
        dict: API metadata
    """
    return {
        "name": settings.app_name,
        "version": "1.0.0",
        "status": "running",
        "docs": "/docs"
    }


@app.on_event("startup")
async def startup_event():
    """
    Startup event handler.
    
    Validates architecture compliance on application startup.
    """
    errors = validate_repository_contracts()
    if errors:
        print("⚠️  Repository contract validation warnings:")
        for error in errors:
            print(f"  - {error}")
    else:
        print("✅ Repository contract validation passed")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
