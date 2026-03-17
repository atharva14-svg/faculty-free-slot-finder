from sqlalchemy import create_engine
from sqlalchemy.engine.url import URL
import traceback
import sys

# Try direct pymysql connection first
try:
    import pymysql
    print("PyMySQL is installed.")
    conn = pymysql.connect(
        host='127.0.0.1',
        user='faculty_server',
        password='P@5sword',
        db='faculty_tt',
        connect_timeout=5
    )
    print("Direct PyMySQL connection successful!")
    conn.close()
except Exception as e:
    print(f"Direct PyMySQL connection failed: {e}")

# Try SQLAlchemy connection
SQLALCHEMY_DATABASE_URL = URL.create(
    "mysql+pymysql",
    username="faculty_server",
    password="P@5sword",
    host="127.0.0.1",
    database="faculty_tt"
)

try:
    print(f"\nAttempting SQLAlchemy connection to: {SQLALCHEMY_DATABASE_URL}")
    engine = create_engine(SQLALCHEMY_DATABASE_URL)
    with engine.connect() as connection:
        print("SQLAlchemy connection successful!")
except Exception as e:
    print("\n--- SQLAlchemy ERROR ---")
    print(f"Error type: {type(e).__name__}")
    print(f"Error message: {e}")
