// Access environment variables with import.meta.env in Vite
// In production, build process will inject the Render API URL
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

export default API_BASE_URL;
