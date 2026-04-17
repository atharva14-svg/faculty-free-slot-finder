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
            "department": faculty.department
        },
        "timetable": timetables
    }

@router.get("/faculty/{name}/substitutes")
def get_faculty_substitutes(name: str, day: str, db: Session = Depends(get_db)):
    """
    Find substitutes for all lectures of a specific faculty on a specific day.
    Substitutes are ranked by:
    1. Do they teach the same subject? (True first)
    2. Lower daily lecture count first
    """
    from sqlalchemy import not_, and_
    from collections import defaultdict
    
    # 1. Fetch absent faculty
    faculty = db.query(Faculty).filter(Faculty.name.ilike(f"%{name}%")).first()
    if not faculty:
        raise HTTPException(status_code=404, detail="Faculty not found")

    # 2. Get the absent faculty's lectures for that day
    absent_lectures = db.query(Timetable).filter(
        Timetable.faculty_id == faculty.id,
        Timetable.day == day,
        not_(Timetable.subject.ilike('%Free slot%'))
    ).order_by(Timetable.start_time).all()

    if not absent_lectures:
        return {
            "faculty": {"id": faculty.id, "name": faculty.name},
            "day": day,
            "lectures": [],
            "message": "No lectures scheduled for this faculty on this day."
        }
        
    # Helper: Convert time to minutes
    def to_minutes(t):
        return t.hour * 60 + t.minute

    # 3. Calculate daily workload for all faculties on that day
    all_daily_slots = db.query(Timetable).filter(
        Timetable.day == day,
        not_(Timetable.subject.ilike('%Free slot%'))
    ).all()
    
    daily_workload = defaultdict(int)
    for slot in all_daily_slots:
        daily_workload[slot.faculty_id] += 1

    # Fetch all faculties to map IDs to details quickly
    all_faculties = db.query(Faculty).all()
    faculty_map = {f.id: f for f in all_faculties}

    # Pre-calculate which faculty teaches which subject (across the whole timetable, any day)
    # We strip out TH/PR prefixes if necessary, or just match substrings. For now, exact substring match is safest.
    # To be thorough but simple, we collect all subjects taught by each faculty.
    all_timetables = db.query(Timetable).filter(not_(Timetable.subject.ilike('%Free slot%'))).all()
    faculty_subjects = defaultdict(set)
    for slot in all_timetables:
        # Normalize subject strings (lowercase, strip whitespace) for better matching
        normalized = slot.subject.lower().strip()
        faculty_subjects[slot.faculty_id].add(normalized)

    result_lectures = []

    # 4. For each lecture, find available substitutes
    for lecture in absent_lectures:
        start_min = to_minutes(lecture.start_time)
        end_min = to_minutes(lecture.end_time)
        
        # Find busy faculties during this specific slot
        busy_faculty_ids = set()
        for slot in all_daily_slots:
            slot_s = to_minutes(slot.start_time)
            slot_e = to_minutes(slot.end_time)
            # Overlap: slot_start < req_end AND slot_end > req_start
            if slot_s < end_min and slot_e > start_min:
                busy_faculty_ids.add(slot.faculty_id)

        # Identify faculty who teach in the same class (same semester + same department)
        # These can exchange lectures on another day — "Class Substitute"
        same_class_faculty_ids = set()
        if lecture.semester and lecture.department:
            same_class_rows = db.query(Timetable.faculty_id).filter(
                Timetable.semester == lecture.semester,
                Timetable.department == lecture.department,
                not_(Timetable.subject.ilike('%Free slot%'))
            ).distinct().all()
            same_class_faculty_ids = {row[0] for row in same_class_rows}

        class_substitutes = []
        other_substitutes = []

        for f_id, f_data in faculty_map.items():
            # Exclude the absent faculty and busy faculties
            if f_id == faculty.id or f_id in busy_faculty_ids:
                continue

            entry = {
                "id": f_data.id,
                "name": f_data.name,
                "department": f_data.department,
                "lectures_today": daily_workload.get(f_id, 0),
            }

            if f_id in same_class_faculty_ids:
                class_substitutes.append(entry)
            else:
                other_substitutes.append(entry)

        # Sort both lists by lecture load (ascending — least busy first)
        class_substitutes.sort(key=lambda x: x["lectures_today"])
        other_substitutes.sort(key=lambda x: x["lectures_today"])

        # Helper to convert to HH:MM format string
        def to_hm(t):
            return f"{t.hour:02d}:{t.minute:02d}"

        result_lectures.append({
            "lecture_id": lecture.id,
            "subject": lecture.subject,
            "classroom": lecture.classroom,
            "semester": lecture.semester,
            "department": lecture.department,
            "start_time": to_hm(lecture.start_time),
            "end_time": to_hm(lecture.end_time),
            "class_substitutes": class_substitutes,
            "other_substitutes": other_substitutes,
        })

    return {
        "faculty": {
            "id": faculty.id,
            "name": faculty.name,
            "department": faculty.department
        },
        "day": day,
        "lectures": result_lectures
    }
