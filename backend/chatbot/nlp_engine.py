import datetime
import os
import re
from thefuzz import process, fuzz
from sqlalchemy.orm import Session
from sqlalchemy import not_
from models import Faculty, Timetable
import google.generativeai as genai

# Configure Gemini API
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
if GEMINI_API_KEY:
    genai.configure(api_key=GEMINI_API_KEY)
else:
    print("WARNING: GEMINI_API_KEY environment variable not set. LLM fallback will be disabled.")

# ──────────────────────────────
#  Department aliases
# (maps user-spoken terms → actual DB department names)
# ──────────────────────────────
DEPT_ALIASES = {
    # CAI and CSE-AI are the same department, stored as 'AI' in the DB
    r'\bcai\b':          'AI',
    r'\bcse[\s\-]?ai\b': 'AI',
    # AIML synonyms
    r'\bai[\s\-]?ml\b':  'AIML',
}

def _normalize_dept(query: str) -> str:
    """Replace dept aliases in the query with canonical names before processing."""
    q = query.lower()
    for pattern, canonical in DEPT_ALIASES.items():
        q = re.sub(pattern, canonical.lower(), q)
    return q


# ──────────────────────────────
#  Helpers
# ──────────────────────────────

def _now():
    now = datetime.datetime.now()
    return now.strftime("%A"), now.time()


def _to_hm(t):
    return t.strftime("%I:%M %p")


def _fuzzy_match_faculty(query: str, faculty_names: list, threshold: int = 65):
    """
    Specifically optimized for faculty names. 
    Handles first name, last name, and middle name matches.
    """
    if not faculty_names:
        return None

    q = query.lower().strip()
    # Remove common titles from query to avoid matching "Dr." as a name part
    q_clean = re.sub(r'\b(dr|mr|mrs|prof|ms)\b\.?', '', q).strip()
    
    # 1. Look for exact name part match (First name or Last name)
    for name in faculty_names:
        name_lower = name.lower()
        # Extract meaningful parts from the DB name (skip titles)
        parts = [p for p in re.split(r'\W+', name_lower) if len(p) > 2 and p not in ('dr', 'mr', 'mrs', 'prof', 'ms')]
        
        # Check if query contains any of the faculty name parts as a word
        for p in parts:
            if re.search(r'\b' + re.escape(p) + r'\b', q_clean):
                return name
            
    # 2. Fallback to generic fuzzy matching on the full query
    match = process.extractOne(q, faculty_names, scorer=fuzz.token_set_ratio)
    if match and match[1] >= threshold:
        return match[0]

    return None


def _fuzzy_match(query: str, options: list, threshold: int = 60):
    """
    Generic fuzzy matching for subjects and departments.
    """
    if not options:
        return None
    q = query.lower().strip()
    match = process.extractOne(q, options, scorer=fuzz.token_set_ratio)
    if match and match[1] >= threshold:
        return match[0]
    return None


# ──────────────────────────────
#  Intent detection
# ──────────────────────────────

INTENT_PATTERNS = {
    "greet":            r"\b(hi|hello|hey|good\s*(morning|afternoon|evening)|howdy|namaste)\b",
    "where_now":        r"\b(where is|where can i find|location of|right now|cabin|office)\b",
    "schedule":         r"\b(schedule|timetable|lectures|classes|routine|time ?table|when does|when is)\b",
    "who_teaches":      r"\b(who teaches|who takes|which faculty|which teacher|teacher(s)? (of|for)|faculty (of|for))\b",
    "free_now":         r"\b(free (faculty|teacher)|available (faculty|teacher)|not teaching|available now|who is free)\b",
    "substitute":       r"\b(substitute|replace|absent|replacement|sub (for|of)?)\b",
    "list_faculty":     r"\b(list (all )?(teacher|faculty)|all (teacher|faculty)|show (teacher|faculty)|how many (teacher|faculty))\b",
    "department":       r"\b(department|dept)\b",
}

def _detect_intent(query: str) -> str:
    q = query.lower()
    for intent, pattern in INTENT_PATTERNS.items():
        if re.search(pattern, q):
            return intent
    return "unknown"


# ──────────────────────────────
#  Main processor
# ──────────────────────────────

# Global cache for performance
_VOCAB_CACHE = {}
_CACHE_TIME = None

def _get_vocab(db: Session):
    global _VOCAB_CACHE, _CACHE_TIME
    now = datetime.datetime.now()
    if not _VOCAB_CACHE or not _CACHE_TIME or (now - _CACHE_TIME).seconds > 300:
        facs = db.query(Faculty).all()
        _VOCAB_CACHE['faculties'] = facs
        _VOCAB_CACHE['faculty_names'] = [f.name for f in facs]
        _VOCAB_CACHE['faculty_map'] = {f.name: f for f in facs}

        subs = db.query(Timetable.subject).distinct().all()
        _VOCAB_CACHE['subject_names'] = [s[0] for s in subs if s[0] and 'free' not in s[0].lower()]

        depts = db.query(Timetable.department).distinct().all()
        _VOCAB_CACHE['dept_names'] = [d[0] for d in depts if d[0]]
        _CACHE_TIME = now
    return _VOCAB_CACHE

def process_chat_query(query: str, db: Session) -> str:
    query = _normalize_dept(query.strip())  # resolve aliases like CAI → AI
    today, now_time = _now()

    # Load DB vocabulary from cache (drastically speeds up response)
    vocab = _get_vocab(db)
    faculties = vocab['faculties']
    faculty_names = vocab['faculty_names']
    faculty_map = vocab['faculty_map']
    subject_names = vocab['subject_names']
    dept_names = vocab['dept_names']

    intent = _detect_intent(query)
    found_faculty = _fuzzy_match_faculty(query, faculty_names)
    found_subject = _fuzzy_match(query, subject_names)
    found_dept    = _fuzzy_match(query, dept_names)

    prefix = ""
    if found_faculty:
        q_clean = re.sub(r'\b(dr|mr|mrs|prof|ms)\b\.?', '', query.lower()).strip()
        parts = [p for p in re.split(r'\W+', found_faculty.lower()) if len(p) > 2 and p not in ('dr', 'mr', 'mrs', 'prof', 'ms')]
        if parts and not any(re.search(r'\b' + re.escape(p) + r'\b', q_clean) for p in parts):
            prefix = f"I couldn't find an exact match for that name, but assuming you meant {found_faculty}: "

    # ── GREET ──
    if intent == "greet":
        return (
            "Hello! I am Kimba, your college assistant.\n"
            "You can ask me things like:\n"
            "• 'Where is Dr. Yogesh right now?'\n"
            "• 'What is the schedule of Prashant?'\n"
            "• 'Who teaches Data Mining?'\n"
            "• 'Who is free right now?'\n"
            "• 'List all teachers in CSE department'"
        )

    # ── WHERE IS FACULTY RIGHT NOW ──
    if intent == "where_now" or (found_faculty and re.search(r'\b(where|find|location|cabin|now)\b', query.lower())):
        if not found_faculty:
            return "Could you tell me which faculty member you are looking for?"

        fac = faculty_map[found_faculty]
        slot = db.query(Timetable).filter(
            Timetable.faculty_id == fac.id,
            Timetable.day == today,
            Timetable.start_time <= now_time,
            Timetable.end_time > now_time
        ).first()

        if slot:
            if 'free' in slot.subject.lower():
                return f"{prefix}**{found_faculty}** has a free slot right now. He/She is likely resting in their cabin."
            else:
                room = slot.classroom or "Unknown Room"
                return f"{prefix}**{found_faculty}** is currently teaching **{slot.subject}** in **Room {room}** until {_to_hm(slot.end_time)}."
        else:
            return f"{prefix}According to the timetable, **{found_faculty}** does not have a class right now. He/She is probably in their cabin."

    # ── SCHEDULE ──
    if intent == "schedule":
        if not found_faculty:
            return "Whose schedule are you looking for? Please mention the faculty name."

        fac = faculty_map[found_faculty]

        # Check if a specific day is mentioned
        days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
        target_day = next((d for d in days if d.lower() in query.lower()), today)

        slots = db.query(Timetable).filter(
            Timetable.faculty_id == fac.id,
            Timetable.day == target_day,
            not_(Timetable.subject.ilike('%free slot%'))
        ).order_by(Timetable.start_time).all()

        if not slots:
            return f"{prefix}**{found_faculty}** has no scheduled classes on **{target_day}**."

        lines = [f"{prefix}📅 **Schedule of {found_faculty}** — {target_day}:\n"]
        for s in slots:
            room = s.classroom or "?"
            lines.append(f"• {_to_hm(s.start_time)} – {_to_hm(s.end_time)}: {s.subject} | Room {room}")
        return "\n".join(lines)

    # ── WHO TEACHES ──
    if intent == "who_teaches" or (found_subject and re.search(r'\b(who|teacher|faculty)\b', query.lower())):
        if not found_subject:
            return "Which subject are you asking about? Please mention the subject name."

        slots = db.query(Timetable).filter(Timetable.subject == found_subject).all()
        fac_ids = set(s.faculty_id for s in slots)
        teachers = db.query(Faculty).filter(Faculty.id.in_(fac_ids)).all()

        if not teachers:
            return f"No faculty found teaching **{found_subject}** in the database."

        names = [t.name for t in teachers]
        return f"**{found_subject}** is taught by:\n" + "\n".join(f"• {n}" for n in names)

    # ── FREE FACULTY RIGHT NOW ──
    if intent == "free_now":
        free_slots = db.query(Timetable).filter(
            Timetable.day == today,
            Timetable.start_time <= now_time,
            Timetable.end_time > now_time,
            Timetable.subject.ilike('%free slot%')
        ).all()

        if not free_slots:
            return f"No faculty are listed with a free slot right now ({today})."

        free_ids = set(s.faculty_id for s in free_slots)
        free_faculties = db.query(Faculty).filter(Faculty.id.in_(free_ids)).all()
        names = [f.name for f in free_faculties]
        count = len(names)
        preview = names[:6]
        msg = f"**{count} faculty** are free right now ({today}):\n" + "\n".join(f"• {n}" for n in preview)
        if count > 6:
            msg += f"\n...and {count - 6} more. Use the **Find Free Faculty** tab for the full list."
        return msg

    # ── SUBSTITUTE FINDER ──
    if intent == "substitute":
        if not found_faculty:
            return "Please specify which faculty is absent so I can find substitutes. (e.g., 'Find substitute for Dr. Yogesh on Monday')"

        days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
        target_day = next((d for d in days if d.lower() in query.lower()), today)

        fac = faculty_map[found_faculty]
        absent_lectures = db.query(Timetable).filter(
            Timetable.faculty_id == fac.id,
            Timetable.day == target_day,
            not_(Timetable.subject.ilike('%free slot%'))
        ).order_by(Timetable.start_time).all()

        if not absent_lectures:
            return f"{prefix}**{found_faculty}** has no lectures on **{target_day}**, so no substitutes are needed."

        all_slots_day = db.query(Timetable).filter(
            Timetable.day == target_day,
            not_(Timetable.subject.ilike('%free slot%'))
        ).all()

        from collections import defaultdict
        workload = defaultdict(int)
        for s in all_slots_day:
            workload[s.faculty_id] += 1

        def to_min(t):
            return t.hour * 60 + t.minute

        lines = [f"{prefix}📋 **Substitutes for {found_faculty}** on {target_day}:\n"]
        for lec in absent_lectures:
            s_min, e_min = to_min(lec.start_time), to_min(lec.end_time)
            busy_ids = {s.faculty_id for s in all_slots_day if to_min(s.start_time) < e_min and to_min(s.end_time) > s_min}
            available = [f for f in faculties if f.id != fac.id and f.id not in busy_ids]
            available.sort(key=lambda f: workload.get(f.id, 0))
            top = available[:3]
            sub_names = ", ".join(f.name for f in top) if top else "No available substitutes found"
            lines.append(f"• {_to_hm(lec.start_time)}–{_to_hm(lec.end_time)} **{lec.subject}** → Suggested: {sub_names}")

        return "\n".join(lines)

    # ── LIST ALL FACULTY ──
    if intent == "list_faculty":
        target = dept_names and found_dept
        if found_dept:
            result = db.query(Faculty).filter(Faculty.department.ilike(f"%{found_dept}%")).all()
            names = [f.name for f in result]
            return f"**Faculty in {found_dept} department** ({len(names)}):\n" + "\n".join(f"• {n}" for n in names)
        else:
            return f"There are **{len(faculties)}** faculty members in the database. Mention a department to filter (e.g., 'List all CSE faculty')."

    # ── DEPARTMENT INFO ──
    if intent == "department" or found_dept:
        result = db.query(Faculty).filter(Faculty.department.ilike(f"%{found_dept}%")).all()
        return f"**{found_dept}** department has **{len(result)}** faculty members."

    # ── CONTEXT-BASED FALLBACK ──
    if found_faculty:
        fac = faculty_map[found_faculty]
        slot = db.query(Timetable).filter(
            Timetable.faculty_id == fac.id,
            Timetable.day == today,
            Timetable.start_time <= now_time,
            Timetable.end_time > now_time
        ).first()
        if slot and 'free' not in slot.subject.lower():
            return f"{prefix}**{found_faculty}** is currently in **Room {slot.classroom or '?'}** teaching **{slot.subject}**. Ask me about their full schedule or to find a substitute!"
        return f"{prefix}I found **{found_faculty}** (Dept: {fac.department}). You can ask me:\n• 'Where is {found_faculty} right now?'\n• 'Schedule of {found_faculty}'\n• 'Substitute for {found_faculty} on Monday'"

    if found_subject:
        return f"You mentioned **{found_subject}**. Want to know who teaches it? Ask: 'Who teaches {found_subject}?'"

    # ── FULL FALLBACK (GEMINI API) ──
    try:
        if not GEMINI_API_KEY:
            return "I'm having a bit of trouble connecting to my AI brain (Gemini API key missing). I can still help with direct timetable questions though!"
            
        model = genai.GenerativeModel('gemini-1.5-flash')
        prompt = (
            "You are Kimba, a college assistant chatbot. Make sure to identify yourself as Kimba. "
            "CRITICAL RULE: You exist strictly to help with college timetable and faculty scheduling. "
            "If the user asks ANY general knowledge, programming, or unrelated question, YOU MUST REFUSE TO ANSWER. "
            "Instead, reply exactly with: 'I am specifically programmed to only answer questions about the college timetable dataset.' "
            "Keep your response concise. Assure the user you do not store chat data.\n\n"
            f"The user says: '{query}'"
        )
        response = model.generate_content(prompt)
        if response.text:
            return response.text.strip()
    except Exception as e:
        print(f"Gemini API Error: {e}")

    return (
        "I'm not sure I understood that. Try asking:\n"
        "• 'Where is Dr. Prashant right now?'\n"
        "• 'Schedule of Yogesh on Wednesday'\n"
        "• 'Who teaches AI?'\n"
        "• 'Who is free now?'\n"
        "• 'Substitute for Mehta on Monday'"
    )
