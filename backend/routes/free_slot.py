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
    db: Session = Depends(get_db)
):
    # Step 1: Determine the valid pool of faculty IDs based on filters
    # We always base filters on Timetable rows (not just Faculty.department)
    # so results are accurate to the actual dataset.

    timetable_filter_query = db.query(Timetable.faculty_id).distinct()

    if department:
        # Filter faculty who have at least one timetable entry in the given department
        timetable_filter_query = timetable_filter_query.filter(
            Timetable.department.ilike(f"%{department}%")
        )

    if semester:
        # Dataset stores semesters as "VI-A", "VIII-A & B", "IV-B", "IV" etc.
        # We match: exact "IV", OR starts with "IV-", OR starts with "IV " 
        # This prevents "IV" from matching "VI", "VII", "VIII" while catching all divisions.
        from sqlalchemy import or_
        timetable_filter_query = timetable_filter_query.filter(
            or_(
                Timetable.semester == semester,                          # e.g. "IV" exactly
                Timetable.semester.ilike(f"{semester}-%"),              # e.g. "IV-A", "IV-B"
                Timetable.semester.ilike(f"{semester} %"),              # e.g. "IV A" (just in case)
            )
        )

    filtered_faculty_ids = [row[0] for row in timetable_filter_query.all()]

    if not filtered_faculty_ids:
        return []

    # Step 2: Calculate daily lecture load for sorting
    daily_slots = db.query(Timetable).filter(
        Timetable.day == day,
        not_(Timetable.subject.ilike('%Free slot%'))
    ).all()
    
    from collections import defaultdict
    lecture_counts = defaultdict(int)
    for slot in daily_slots:
        lecture_counts[slot.faculty_id] += 1

    # Step 3: Find faculty who ARE teaching during the requested time slot on the requested day
    # Overlap logic: A slot overlaps if (slot.start_time < requested_end_time) AND (slot.end_time > requested_start_time)
    busy_slots = db.query(Timetable).filter(
        Timetable.day == day,
        Timetable.start_time < end_time,
        Timetable.end_time > start_time,
        not_(Timetable.subject.ilike('%Free slot%'))
    ).all()
    
    # Helper to convert time to minutes since midnight
    def to_minutes(t: time) -> int:
        return t.hour * 60 + t.minute

    # Helper to convert minutes back to "HH:MM:SS"
    def to_time_str(m: int) -> str:
        return f"{m // 60:02d}:{m % 60:02d}:00"

    req_start = to_minutes(start_time)
    req_end = to_minutes(end_time)
    
    faculty_busy = defaultdict(list)
    for slot in busy_slots:
        faculty_busy[slot.faculty_id].append((to_minutes(slot.start_time), to_minutes(slot.end_time)))
        
    result = []
    faculty_records = {f.id: f for f in db.query(Faculty).filter(Faculty.id.in_(filtered_faculty_ids)).all()}
    
    for f_id in filtered_faculty_ids:
        # Initial free slot is the entire requested duration
        f_free = [(req_start, req_end)]
        for b_start, b_end in faculty_busy.get(f_id, []):
            new_free = []
            for fs, fe in f_free:
                # If no overlap
                if b_end <= fs or b_start >= fe:
                    new_free.append((fs, fe))
                else:
                    # Overlap found, split the available slot
                    if fs < b_start:
                        new_free.append((fs, b_start))
                    if b_end < fe:
                        new_free.append((b_end, fe))
            f_free = new_free
            
        # Filter out extremely small fragments if needed, e.g., less than 15 mins (optional, but good for cleanliness)
        f_free = [(s, e) for s, e in f_free if (e - s) >= 15]
            
        if f_free:
            fac = faculty_records[f_id]
            free_slots_formatted = [
                {
                    "start_time": to_time_str(fs),
                    "end_time": to_time_str(fe)
                } for fs, fe in f_free
            ]
            
            # Find previous and next lectures for context
            faculty_all_slots = [
                slot for slot in daily_slots if slot.faculty_id == f_id
            ]
            
            # Sort slots by start time
            faculty_all_slots.sort(key=lambda x: to_minutes(x.start_time))
            
            previous_lecture = None
            next_lecture = None
            
            # Request time bounds
            for slot in faculty_all_slots:
                # Finding previous lecture (closest slot naturally ending before or right when the request starts)
                slot_end_mins = to_minutes(slot.end_time)
                if slot_end_mins <= req_start:
                    previous_lecture = {
                        "subject": slot.subject,
                        "start_time": to_time_str(to_minutes(slot.start_time)),
                        "end_time": to_time_str(slot_end_mins),
                        "classroom": slot.classroom,
                        "semester": slot.semester
                    }
                    
                # Finding next lecture (first slot naturally starting at or after the request ends)
                slot_start_mins = to_minutes(slot.start_time)
                if slot_start_mins >= req_end and next_lecture is None:
                    next_lecture = {
                        "subject": slot.subject,
                        "start_time": to_time_str(slot_start_mins),
                        "end_time": to_time_str(to_minutes(slot.end_time)),
                        "classroom": slot.classroom,
                        "semester": slot.semester
                    }

            result.append({
                "id": fac.id,
                "name": fac.name,
                "department": fac.department,
                "lectures_today": lecture_counts[f_id],
                "free_slots": free_slots_formatted,
                "previous_lecture": previous_lecture,
                "next_lecture": next_lecture
            })
            
    # Sort the result by number of lectures today (ascending) so those with fewer lectures show first
    result.sort(key=lambda x: x["lectures_today"])
    return result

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
        # Exact match to keep consistent with free-faculty endpoint
        query = query.filter(Timetable.semester == semester)
        
    subjects = query.all()
    return [s[0] for s in subjects if s[0]]

@router.get("/departments")
def get_departments(db: Session = Depends(get_db)):
    """Return distinct department values actually present in the timetable dataset."""
    rows = db.query(Timetable.department).distinct().all()
    # Filter out None/empty, sort alphabetically
    depts = sorted({r[0] for r in rows if r[0] and r[0].strip()})
    return depts

@router.get("/semesters")
def get_semesters(
    department: Optional[str] = Query(None, description="Filter by department"),
    db: Session = Depends(get_db)
):
    """Return distinct semester values actually present in the timetable dataset."""
    query = db.query(Timetable.semester).distinct()
    if department:
        query = query.filter(Timetable.department.ilike(f"%{department}%"))
    rows = query.all()
    raw = [r[0] for r in rows if r[0] and r[0].strip()]

    # Sort Roman numerals in correct order
    roman_order = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"]
    def sem_sort_key(s):
        s = s.strip()
        try:
            return roman_order.index(s)
        except ValueError:
            return len(roman_order)  # unknown semesters go last

    return sorted(raw, key=sem_sort_key)
