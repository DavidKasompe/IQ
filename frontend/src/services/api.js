import axios from 'axios';

const HTTP_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000').replace(/\/$/, '');
const API_PREFIX = (import.meta.env.VITE_API_PREFIX ?? '/api/v1').replace(/\/$/, '');

const api = axios.create({
  baseURL: `${HTTP_BASE_URL}${API_PREFIX}`,
  headers: {
    'Content-Type': 'application/json'
  }
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      return Promise.reject(error.response.data ?? error);
    }
    return Promise.reject(error);
  }
);

export { HTTP_BASE_URL, API_PREFIX };
export default api;
