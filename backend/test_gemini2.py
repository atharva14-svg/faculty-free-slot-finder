import os
import traceback
import google.generativeai as genai
from dotenv import load_dotenv

load_dotenv()
try:
    genai.configure(api_key=os.getenv('GEMINI_API_KEY'))
    model = genai.GenerativeModel('gemini-2.5-flash')
    response = model.generate_content('Hi')
    print("SUCCESS")
    print(response.text)
except Exception as e:
    with open('gemini_error2.txt', 'w') as f:
        f.write(str(e) + "\n\n")
        f.write(traceback.format_exc())
    print("FAILED")
