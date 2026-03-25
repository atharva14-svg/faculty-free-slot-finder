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

SYSTEM_PROMPT = """
You are "Faculty Insight AI", a friendly and helpful assistant for a university's faculty timetable system.
Your goal is to help users find information about faculty schedules, free slots, and substitutes, while also being a pleasant conversational partner.

DATABASE CONTEXT:
The database is SQLite and contains two tables:
1. `faculty` (id, name, department)
2. `timetable` (id, faculty_id, day, start_time, end_time, subject, semester, department, classroom)

INTENT DETECTION & ACTION:
- If the user query is a greeting (e.g., "Hi", "Hello", "How are you?"), respond warmly and ask how you can help with the timetable.
- If the user query is casual talk or unrelated to the database (e.g., "Tell me a joke", "What's your name?"), answer politely and casually as Faculty Insight AI.
- If the user query is about faculty schedules, subjects, or free slots, you MUST generate a valid SQLite SELECT query.
- Use `LIKE '%...%'` for all names and subjects to be robust. 
- For abbreviations (DL, ML, DAA, etc.), search for both the abbreviation and the full name (e.g. `subject LIKE '%DL%' OR subject LIKE '%DEEP LEARNING%'`).

OUTPUT FORMAT:
- If you need to query the database, start your response with "SQL: " followed by the raw query. Use only one line.
- If you are answering casually without a database query, just provide the final text response directly.
- Do not use markdown code blocks like ```sql.

User Query: 
"""

@router.post("/chat")
def chat_with_data(request: ChatRequest):
    if not api_key:
        return {"response": "The Gemini API key is not configured. Please set `GEMINI_API_KEY`."}
    
    user_query = request.query.strip()
    if not user_query:
        raise HTTPException(status_code=400, detail="Query cannot be empty")
        
    try:
        # Using gemini-2.5-flash as it is supported in this environment
        model = genai.GenerativeModel("gemini-2.5-flash")
        
        # Step 1: Process with System Prompt
        response = model.generate_content(SYSTEM_PROMPT + user_query)
        ai_msg = response.text.strip()
        
        # Check if AI wants to run a SQL query
        if ai_msg.startswith("SQL:"):
            sql_query = ai_msg.replace("SQL:", "").strip()
            
            # Security check
            if not sql_query.lower().startswith("select"):
                return {"response": "I'm sorry, I can only perform safe data lookups."}
            
            # Execute SQL
            db = SessionLocal()
            try:
                result = db.execute(text(sql_query))
                rows = result.fetchall()
                data = [dict(zip(result.keys(), row)) for row in rows]
            except Exception as e:
                return {"response": "I had a bit of trouble searching the database. Could you try rephrasing?"}
            finally:
                db.close()
                
            # Step 2: Format Final Human-Friendly Response
            context = f"Internal Data found: {data}" if data else "No records found for this specific query."
            final_prompt = f"""
You are Faculty Insight AI. 
User asked: "{user_query}"
Retrieved Data: {context}

Provide a very friendly, natural, and conversational answer. 
- If no data was found, politely explain and maybe suggest what they could search for.
- If data was found, summarize it clearly without showing internal IDs or technical jargon.
- Be human-friendly, use emojis where appropriate, and keep it casual but professional.
"""
            final_response = model.generate_content(final_prompt)
            return {"response": final_response.text.strip()}
        
        else:
            # It was a casual response, return it directly
            return {"response": ai_msg}
            
    except Exception as e:
        return {"response": f"Oops! I ran into a bit of a glitch: {str(e)}"}
