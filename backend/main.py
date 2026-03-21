from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import engine, Base
import models
from routes import faculty, free_slot, chat

# Create the database tables
models.Base.metadata.create_all(bind=engine)

app = FastAPI(title="Faculty Timetable and Free Slot Finder")

# Set up CORS for React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In production, replace with frontend URL (e.g., http://localhost:5173)
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

import os
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse

# Include API Routers
app.include_router(faculty.router, prefix="/api")
app.include_router(free_slot.router, prefix="/api")
app.include_router(chat.router, prefix="/api")

# Serve React Frontend Build
try:
    app.mount("/assets", StaticFiles(directory="../frontend/dist/assets"), name="assets")
except Exception as e:
    print("Warning: /assets folder not found. Please build the frontend first.")

@app.get("/{full_path:path}")
def serve_react_app(full_path: str):
    file_path = os.path.join("../frontend/dist", full_path)
    if os.path.exists(file_path) and os.path.isfile(file_path):
        return FileResponse(file_path)
    
    index_path = "../frontend/dist/index.html"
    if os.path.exists(index_path):
        return FileResponse(index_path)
        
    return {"message": "Welcome to Faculty Timetable API. Frontend is not built yet."}
