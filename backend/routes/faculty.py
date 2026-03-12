from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
from models import Faculty, Timetable

router = APIRouter()

@router.get("/faculties")
def get_all_faculties(db: Session = Depends(get_db)):
    faculties = db.query(Faculty).all()
    return [{"id": f.id, "name": f.name} for f in faculties]

@router.get("/faculty/{name}")
def get_faculty_timetable(name: str, db: Session = Depends(get_db)):
    # Find the faculty by name (case-insensitive search)
    faculty = db.query(Faculty).filter(Faculty.name.ilike(f"%{name}%")).first()
    
    if not faculty:
        raise HTTPException(status_code=404, detail="Faculty not found")
        
    # Get all timetable entries for the faculty and order them by day and time
    # A simple mapping to sort by day of week
    day_order = {
        "Monday": 1, "Tuesday": 2, "Wednesday": 3, 
        "Thursday": 4, "Friday": 5, "Saturday": 6
    }
    
    timetables = db.query(Timetable).filter(Timetable.faculty_id == faculty.id).all()
    
    # Sort in memory
    timetables.sort(key=lambda x: (day_order.get(x.day.value, 7), x.start_time))
    
    return {
        "faculty": {
            "id": faculty.id,
            "name": faculty.name,
            "department": faculty.department,
            "expertise": faculty.expertise
        },
        "timetable": timetables
    }
