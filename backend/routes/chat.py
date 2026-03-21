import os
import sqlite3
from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from database import get_db, SessionLocal
from sqlalchemy import text
from dotenv import load_dotenv

import google.generativeai as genai

load_dotenv()

# Configure Gemini
api_key = os.getenv("GEMINI_API_KEY")
if api_key:
    genai.configure(api_key=api_key)

router = APIRouter(tags=["Chatbot"])

class ChatRequest(BaseModel):
    query: str

SCHEMA_PROMPT = """
You are a Text-to-SQL assistant for a university faculty timetable database.
The database is SQLite and contains two tables:

1. `faculty`
- id (INTEGER, PRIMARY KEY)
- name (VARCHAR)
- department (VARCHAR)

2. `timetable`
- id (INTEGER, PRIMARY KEY)
- faculty_id (INTEGER, FOREIGN KEY TO faculty.id)
- day (VARCHAR) - Values like 'Monday', 'Tuesday', ...
- start_time (TIME)
- end_time (TIME)
- subject (VARCHAR)
- semester (VARCHAR)
- department (VARCHAR)
- classroom (VARCHAR)

CRITICAL INSTRUCTIONS:
- Subjects in the database often combine prefixes, abbreviations, and full names (e.g. 'DL TH:DEEP LEARNING', 'PR:DEEP LEARNING', 'DAA TH:DESIGN ANALYSIS AND ALGORITHAM').
- When the user asks about an abbreviation (e.g., 'DL', 'ML', 'DAA', 'NLP', 'SE', 'BI', 'CAOS'), you MUST use a `LIKE` query that checks for BOTH the abbreviation and the full expanded name (e.g. `subject LIKE '%DL%' OR subject LIKE '%DEEP LEARNING%'`).
- Use `LIKE '%...%'` for ALL subject or name filtering to be case-insensitive and robust against prefixes like 'TH:' (Theory) or 'PR:' (Practical).

Based on the user's question, write a valid SQLite query to fetch the requested information.
Only return the raw SQL query code. Do not include markdown formatting (like ```sql), just the query text.
If the question is completely unrelated to faculty timetables or slots, return exactly: DONT_KNOW

User query: 
"""

@router.post("/chat")
def chat_with_data(request: ChatRequest):
    if not api_key:
        return {"response": "The Gemini API key is not configured in the backend `.env` file. Please set `GEMINI_API_KEY` to use the chatbot."}
    
    user_query = request.query.strip()
    if not user_query:
        raise HTTPException(status_code=400, detail="Query cannot be empty")
        
    try:
        model = genai.GenerativeModel("gemini-2.5-flash")
        
        # Step 1: Generate SQL query
        sql_prompt = SCHEMA_PROMPT + user_query
        sql_response = model.generate_content(sql_prompt)
        sql_query = sql_response.text.strip()
        
        if "DONT_KNOW" in sql_query:
            return {"response": "I can only answer questions related to the faculty timetable dataset."}
            
        # Remove any Markdown code blocks if the model ignored instructions
        sql_query = sql_query.replace("```sql\n", "").replace("```sqlite\n", "").replace("```\n", "").replace("```", "").strip()
        
        with open("last_sql_query.log", "w") as sf:
            sf.write(f"USER QUERY: {user_query}\nSQL QUERY:\n{sql_query}\n")
        
        # Security check (ensure it's only SELECT)
        if not sql_query.lower().startswith("select"):
            return {"response": "I'm sorry, I couldn't formulate a safe query for that."}
            
        # Step 2: Execute SQL query
        db = SessionLocal()
        try:
            result = db.execute(text(sql_query))
            rows = result.fetchall()
            columns = result.keys()
            
            # Format results as a list of dicts
            data = [dict(zip(columns, row)) for row in rows]
        except Exception as db_e:
            db.close()
            return {"response": f"Sorry, I encountered an error querying the database. I tried: {sql_query}"}
        finally:
            db.close()
            
        # Step 3: Format the natural language response
        if not data:
            data_context = "The query returned no results."
        else:
            data_context = f"Here is the data found: {data}"
            
        final_prompt = f"""
You are an AI assistant helping a user with their faculty timetable query.
User asked: "{user_query}"
Data retrieved from database: {data_context}
Database SQL Query used: {sql_query}

Provide a clear, natural language answer based ONLY on the data retrieved above. Keep it concise, helpful, and friendly. Do not output the SQL query to the user, just answer the question.
"""
        final_response = model.generate_content(final_prompt)
        
        return {"response": final_response.text.strip()}
        
    except Exception as e:
        return {"response": f"An error occurred: {str(e)}"}
