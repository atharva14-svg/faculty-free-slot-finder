import google.generativeai as genai
import os
from dotenv import load_dotenv

load_dotenv()
try:
    genai.configure(api_key=os.getenv('GEMINI_API_KEY'))
    models = [m.name for m in genai.list_models() if 'generateContent' in m.supported_generation_methods]
    with open('available_models.txt', 'w') as f:
        f.write('\n'.join(models))
except Exception as e:
    with open('available_models.txt', 'w') as f:
        f.write(str(e))
