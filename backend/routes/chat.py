from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session
from database import get_db
from chatbot.nlp_engine import process_chat_query

router = APIRouter(tags=["Chatbot"])

class ChatRequest(BaseModel):
    query: str

class ChatResponse(BaseModel):
    response: str

@router.post("/chat", response_model=ChatResponse)
def handle_chat_query(request: ChatRequest, db: Session = Depends(get_db)):
    user_query = request.query.strip()
    if not user_query:
        raise HTTPException(status_code=400, detail="Query cannot be empty")
        
    try:
        # Use the advanced NLP engine from the remote branch
        reply_text = process_chat_query(user_query, db)
        return ChatResponse(response=reply_text)
    except Exception as e:
        return ChatResponse(response=f"Oops! I ran into a bit of a glitch: {str(e)}")

