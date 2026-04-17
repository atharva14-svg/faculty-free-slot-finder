# Faculty Insight: Administrative Timetable Portal

Faculty Insight is a comprehensive full-stack application designed for administrative staff to manage, query, and optimize faculty schedules. The platform streamlines timetable management by providing rapid lookup tools for faculty availability, free slots, and substitute recommendations.

Here is website link: https://faculty-free-slot-finder-1.onrender.com/
## Core Features

1. **Faculty Timetable Lookup**: Instantly view the weekly schedule for any specific faculty member, complete with subjects, classrooms, and semesters.
2. **Free Slot Finder**: Identify which faculty members are available during a specific day and time interval. Returns results prioritized by the lowest daily workload, and provides context on their surrounding lectures.
3. **Substitute Recommender**: For an absent faculty member, the system automatically finds available substitutes for all of that day's scheduled lectures. Substitutes are intelligently ranked first by subject expertise and second by their daily workload.

## Technology Stack

- **Frontend**: React.js, Vite, Axios, Framer Motion, Lucide React (Icons)
- **Backend**: Python (FastAPI), SQLAlchemy, Pandas
- **Database**: MySQL

---

## Setup & Run Instructions

Follow these exact terminal commands to set up and run the project locally.

### 1. Database Setup
Ensure you have a local MySQL server running.
Create a user named `faculty_server` with the password `Faculty@123` with permissions to create databases (or update the credentials in `backend/init_schema.py` and `backend/database.py`).

### 2. Backend Initialization
Open a terminal and navigate to the backend directory:
```bash
cd backend
```

Create and activate a virtual environment (optional but recommended):
```bash
python -m venv venv
# On Windows:
venv\Scripts\activate
# On MacOS/Linux:
source venv/bin/activate
```

Install the required Python dependencies:
```bash
pip install fastapi uvicorn sqlalchemy pymysql pandas
```

Initialize the database schema and import the CSV dataset:
```bash
python init_schema.py
python import_data.py
```

Start the FastAPI backend server:
```bash
python -m uvicorn main:app --reload
```
*The backend API will run on http://localhost:8000*

### 3. Frontend Initialization
Open a new, separate terminal and navigate to the frontend directory:
```bash
cd frontend
```

Install the Node dependencies:
```bash
npm install
```

Start the React development server:
```bash
npm run dev
```
*The frontend application will typically run on http://localhost:5173. Open this link in your web browser to access the portal.*
