# Faculty Timetable and Free Slot Finder System

This is a modern, full-stack application for managing and displaying faculty schedules, as well as finding available faculty members based on specific time constraints and advanced filters.

## Stack
- **Backend:** FastAPI (Python), SQLAlchemy, MySQL, Pandas
- **Frontend:** React + Vite, Framer Motion, Lucide React, Custom CSS (Glassmorphism)
- **Database:** MySQL

## Prerequisites
- **Python 3.9+**
- **Node.js (npm)**
- **MySQL Server** running locally (or remotely)

## 1. Setup Database

1. Open your MySQL client or command line.
2. Create the database:
   ```sql
   CREATE DATABASE IF NOT EXISTS faculty_db;
   ```
3. If your MySQL username/password is different than `root` with no password, please update the connection string in `backend/database.py`:
   ```python
   SQLALCHEMY_DATABASE_URL = "mysql+pymysql://<user>:<password>@localhost/faculty_db"
   ```

## 2. Setup & Run Backend

1. Navigate to the `backend` folder.
2. Activate the virtual environment (created during setup):
   - Windows: `.\venv\Scripts\Activate.ps1` (or `.bat`)
   - Mac/Linux: `source venv/bin/activate`
3. Install dependencies:
   ```bash
   pip install fastapi uvicorn sqlalchemy pymysql pandas python-multipart
   ```
4. **Import the Dataset:**
   Run the data import script to seed the database with the provided CSV. Make sure you are in the `backend` directory.
   ```bash
   python import_data.py
   ```
5. **Start the FastAPI Server:**
   ```bash
   uvicorn main:app --reload
   ```
   The backend will start at `http://127.0.0.1:8000`. You can view the interactive API docs at `http://127.0.0.1:8000/docs`.

## 3. Setup & Run Frontend

1. Open a new terminal.
2. Navigate to the `frontend` directory.
   ```bash
   cd frontend
   ```
3. Install dependencies:
   ```bash
   npm install
   ```
4. **Start the Vite React Dev Server:**
   ```bash
   npm run dev
   ```
5. Open the displayed URL (usually `http://localhost:5173`) in your browser to interact with the application.

## Features Included
- **Stunning UI** using advanced CSS grids, glassmorphism, dynamic animations (Framer Motion).
- **Search Faculty Timetable:** View individual schedules.
- **Find Free Faculty:** Input a day, time window, and optional filters (department, semester, expertise) to discover who is available.
- **Data importer:** A Pandas-based python script that elegantly syncs CSV updates directly into normalized MySQL tables.
