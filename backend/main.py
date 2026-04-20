import os
from dotenv import load_dotenv
load_dotenv() # Load environment variables from .env file

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import engine, Base
import models
from routes import faculty, free_slot, chat
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse

# Create the database tables
models.Base.metadata.create_all(bind=engine)

app = FastAPI(title="Faculty Timetable and Free Slot Finder")

# Set up CORS logic to be more secure
# Default allows localhost, but can be overridden by environment variable for production
allowed_origins = os.getenv("ALLOWED_ORIGINS", "http://localhost:5173,http://localhost:8000").split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in allowed_origins if origin.strip()],
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"], # Limit methods instead of ["*"]
    allow_headers=["*"],
)

# Include API Routers
app.include_router(faculty.router, prefix="/api")
app.include_router(free_slot.router, prefix="/api")
app.include_router(chat.router, prefix="/api")

# Define absolute paths for frontend files
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
# frontend is one level up from backend
FRONTEND_DIST_DIR = os.path.normpath(os.path.join(BASE_DIR, "..", "frontend", "dist"))

# Serve React Frontend Build
assets_dir = os.path.join(FRONTEND_DIST_DIR, "assets")
try:
    if os.path.exists(assets_dir):
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")
    else:
        print(f"Warning: assets folder not found at {assets_dir}. Please build the frontend first.")
except Exception as e:
    print(f"Error mounting assets: {e}")

@app.get("/{full_path:path}")
def serve_react_app(full_path: str):
    # 1. Check if requesting a specific file from dist (e.g., logo.png, robots.txt)
    # Ignore empty path (root) to avoid treating directory as file
    file_path = os.path.join(FRONTEND_DIST_DIR, full_path)
    if full_path and os.path.exists(file_path) and os.path.isfile(file_path):
        return FileResponse(file_path)
    
    # 2. Otherwise, serve index.html for SPA routing (handles root '/' and any browser-side routes)
    index_path = os.path.join(FRONTEND_DIST_DIR, "index.html")
    if os.path.exists(index_path):
        return FileResponse(index_path)
        
    # 3. Fallback message with debug info
    return {
        "message": "Welcome to Faculty Timetable API. Frontend is not built yet.",
        "debug_info": {
            "cwd": os.getcwd(),
            "frontend_dist": FRONTEND_DIST_DIR,
            "index_exists": os.path.exists(index_path)
        }
    }
