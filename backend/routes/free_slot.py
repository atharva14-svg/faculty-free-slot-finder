from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_, and_, not_
from typing import Optional
from datetime import time
from database import get_db
from models import Faculty, Timetable

router = APIRouter()

@router.get("/free-faculty")
def get_free_faculty(
    day: str = Query(..., description="Day of the week (e.g., Monday)"),
    start_time: time = Query(..., description="Start time in HH:MM:SS format"),
    end_time: time = Query(..., description="End time in HH:MM:SS format"),
    department: Optional[str] = Query(None, description="Filter by faculty department"),
    semester: Optional[str] = Query(None, description="Filter by semester currently taught"),
    subject_preference: Optional[str] = Query(None, description="Filter by subject expertise"),
    db: Session = Depends(get_db)
):
    # Step 1: Base query for all faculty
    faculty_query = db.query(Faculty)
    
    if department:
        faculty_query = faculty_query.filter(Faculty.department.ilike(f"%{department}%"))
    if subject_preference:
        faculty_query = faculty_query.filter(Faculty.expertise.ilike(f"%{subject_preference}%"))
        
    # Get potentially filtered list of faculty ids
    filtered_faculty_ids = [f.id for f in faculty_query.all()]
    
    if not filtered_faculty_ids:
        return []
        
    # Step 2: Find faculty who ARE teaching during the requested time slot on the requested day
    # Overlap logic: A slot overlaps if (slot.start_time < requested_end_time) AND (slot.end_time > requested_start_time)
    busy_slots = db.query(Timetable).filter(
        Timetable.day == day,
        Timetable.start_time < end_time,
        Timetable.end_time > start_time,
        not_(Timetable.subject.ilike('%Free slot%'))
    ).all()
    
    busy_faculty_ids = set([slot.faculty_id for slot in busy_slots])
    
    # Optional semester filter - we only want faculty who teach in this semester AT ALL, and are free right now
    if semester:
        teaching_in_sem = db.query(Timetable.faculty_id).filter(Timetable.semester.ilike(f"%{semester}%")).distinct().all()
        teaching_sem_ids = {f_id[0] for f_id in teaching_in_sem}
        filtered_faculty_ids = [f_id for f_id in filtered_faculty_ids if f_id in teaching_sem_ids]
    
    # Step 3: Filter out busy faculty
    free_faculty_ids = [f_id for f_id in filtered_faculty_ids if f_id not in busy_faculty_ids]
    
    # Step 4: Retrieve final faculty records
    free_faculty = db.query(Faculty).filter(Faculty.id.in_(free_faculty_ids)).all()
    
    return free_faculty

@router.get("/subjects")
def get_subjects(
    department: Optional[str] = Query(None, description="Filter by department"),
    semester: Optional[str] = Query(None, description="Filter by semester"),
    db: Session = Depends(get_db)
):
    query = db.query(Timetable.subject).distinct()
    if department:
        query = query.filter(Timetable.department.ilike(f"%{department}%"))
    if semester:
        query = query.filter(Timetable.semester.ilike(f"%{semester}%"))
        
    subjects = query.all()
    return [s[0] for s in subjects if s[0]]
