// In production (Render), the backend and frontend are hosted together, so we use relative '/api' path.
// In development (Vite), we point to the local FastAPI server.
const isDevelopment = import.meta.env.MODE === 'development';
const API_BASE_URL = import.meta.env.VITE_API_URL || (isDevelopment ? 'http://localhost:8000/api' : '/api');

export default API_BASE_URL;
