import pandas as pd
from sqlalchemy.orm import Session
from database import engine, SessionLocal
import models
from datetime import datetime

# Initialize Database tables
models.Base.metadata.create_all(bind=engine)

def import_data(csv_file_path:str):
    print(f"Reading dataset: {csv_file_path}")
    df = pd.read_csv(csv_file_path)
    
    # Replace NaN with None for database compatibility
    df = df.where(pd.notnull(df), None)
    
    db: Session = SessionLocal()
    
    try:
        # Clear existing data to prevent duplicates on re-run
        print("Clearing existing timetable data...")
        db.query(models.Timetable).delete()
        db.query(models.Faculty).delete()
        db.commit()
        
        faculty_cache = {}
        
        for index, row in df.iterrows():
            row_dict = row.to_dict()
            for k, v in row_dict.items():
                if pd.isna(v):
                    row_dict[k] = None
                    
            f_name = row_dict['Faculty Name']
            f_dept = row_dict['Department']
            
            # 1. Insert or Fetch Faculty
            if f_name not in faculty_cache:
                faculty_record = db.query(models.Faculty).filter(models.Faculty.name == f_name).first()
                if not faculty_record:
                    faculty_record = models.Faculty(
                        name=f_name, 
                        department=f_dept
                    )
                    db.add(faculty_record)
                    db.commit()
                    db.refresh(faculty_record)
                faculty_cache[f_name] = faculty_record
            else:
                faculty_record = faculty_cache[f_name]
                
            # 2. Insert Timetable Entry
            # Convert time strings to time objects
            start_time = datetime.strptime(str(row_dict['StartTime']), '%H:%M').time()
            end_time = datetime.strptime(str(row_dict['EndTime']), '%H:%M').time()
            
            timetable_entry = models.Timetable(
                faculty_id=faculty_record.id,
                day=row_dict['Day'],
                start_time=start_time,
                end_time=end_time,
                subject=row_dict['Subject'],
                semester=row_dict['Semester'],
                department=row_dict['Department'], # subject department context
                classroom=row_dict['Classroom']
            )
            db.add(timetable_entry)
            
        db.commit()
        print("Data imported successfully!")
        
    except Exception as e:
        print(f"An error occurred: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    import_data("../dataset/timetable.csv")
