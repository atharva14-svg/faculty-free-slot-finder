from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker
from sqlalchemy.engine.url import URL

# Database URL format: mysql+pymysql://<user>:<password>@<host>/<dbname>
SQLALCHEMY_DATABASE_URL = URL.create(
    "mysql+pymysql",
    username="faculty_server",
    password="P@5sword",
    host="127.0.0.1",
    database="faculty_tt"
)

engine = create_engine(SQLALCHEMY_DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()

# Dependency to get DB session
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
