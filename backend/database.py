from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

# Switched to SQLite for easier setup and portability
SQLALCHEMY_DATABASE_URL = "sqlite:///./faculty_tt.db"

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
