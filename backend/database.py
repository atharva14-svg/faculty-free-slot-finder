from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

import os

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
# faculty_tt.db is located in the root directory, which is one level up from backend
db_path = os.path.normpath(os.path.join(BASE_DIR, "..", "faculty_tt.db"))
SQLALCHEMY_DATABASE_URL = f"sqlite:///{db_path}"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False}
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()

# Dependency to get DB session
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
