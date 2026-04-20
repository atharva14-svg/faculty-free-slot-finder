# Faculty Insight: Administrative Timetable Portal

Faculty Insight is a comprehensive full-stack application designed for administrative staff to manage, query, and optimize faculty schedules. The platform streamlines timetable management by providing rapid lookup tools for faculty availability, free slots, substitute recommendations, and an AI-powered college assistant chatbot named Kimba.

Here is website link: https://faculty-free-slot-finder-1.onrender.com/

## Core Features

1. **Faculty Timetable Lookup**: Instantly view the weekly schedule for any specific faculty member, complete with subjects, classrooms, and semesters.
2. **Free Slot Finder**: Identify which faculty members are available during a specific day and time interval. Returns results prioritized by the lowest daily workload, and provides context on their surrounding lectures.
3. **Substitute Recommender**: For an absent faculty member, the system automatically finds available substitutes for all of that day's scheduled lectures. Substitutes are intelligently ranked first by subject expertise and second by their daily workload.
4. **AI Assistant (Kimba)**: A natural language chatbot that intelligently parses user queries to answer questions like "Where is Dr. Smith right now?" or "Who teaches AI?", with an automatic LLM fallback for dynamic conversational context.

## Technology Stack

- **Frontend**: React.js, Vite, Axios, Framer Motion, Lucide React (Icons)
- **Backend**: Python (FastAPI), SQLAlchemy, Pandas, Google Generative AI (Gemini)
- **Database**: SQLite (Local, portable database)

---

## Setup & Run Instructions

Follow these exact terminal commands to set up and run the project locally.

### 1. Backend Initialization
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
pip install -r requirements.txt
```

**Environment Variables Setup (Crucial for Security):**
1. Make a copy of the `.env.example` file and rename it to `.env`.
2. Open the new `.env` file and strictly configure your `.env` variables. Place your personal Google Gemini API key here for context fallbacks.
```env
GEMINI_API_KEY=your_gemini_key_here
ALLOWED_ORIGINS=http://localhost:5173,http://localhost:8000
```

### 2. Database Setup

Populate the local SQLite schema and import the CSV dataset:
```bash
python import_data.py
```
*(Note: You only need to run this command **once**. The application works out of the generated `faculty_tt.db` securely. Do not constantly run it unless you alter the underlying `dataset.csv`.)*

### 3. Start the Backend

Start the FastAPI backend server:
```bash
uvicorn main:app --reload
```
*The backend API will run on http://localhost:8000*

### 4. Frontend Initialization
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
