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

# Include API Routers
app.include_router(faculty.router, prefix="/api")
app.include_router(free_slot.router, prefix="/api")
app.include_router(chat.router, prefix="/api")

@app.get("/")
def read_root():
    return {"message": "Welcome to Faculty Timetable API"}
