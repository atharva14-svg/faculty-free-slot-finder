from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session
from database import get_db
from chatbot.nlp_engine import process_chat_query

router = APIRouter()

class ChatRequest(BaseModel):
    message: str

class ChatResponse(BaseModel):
    reply: str

@router.post("/chat", response_model=ChatResponse)
def handle_chat_query(request: ChatRequest, db: Session = Depends(get_db)):
    reply_text = process_chat_query(request.message, db)
    return ChatResponse(reply=reply_text)
