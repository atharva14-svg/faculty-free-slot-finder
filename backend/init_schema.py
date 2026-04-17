from sqlalchemy import create_engine, text
from sqlalchemy.engine.url import URL
import traceback

try:
    url = URL.create(
        "mysql+pymysql",
        username="faculty_server",
        password="Faculty@123",
        host="127.0.0.1"
    )
    engine = create_engine(url)
    with engine.connect() as conn:
        conn.execute(text('CREATE DATABASE IF NOT EXISTS faculty_tt'))
        if hasattr(conn, 'commit'):
            conn.commit()
    print("Schema faculty_tt created successfully.")
except Exception as e:
    print("Error creating database:")
    print(traceback.format_exc())
