import axios from 'axios';

const API = axios.create({
    baseURL: '/api', // Proxy handles this -> http://localhost:5001/api
});

// Add a request interceptor to attach the Token
API.interceptors.request.use((config) => {
    const token = localStorage.getItem('adminToken');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
}, (error) => {
    return Promise.reject(error);
});

// Chat API
export const sendMessage = (message) => API.post('/chat', { userMessage: message });

// Admin API
export const uploadManualData = (data) => API.post('/admin/teach', data);
export const uploadPdf = (formData) => API.post('/admin/upload-pdf', formData, {
    headers: {
        'Content-Type': 'multipart/form-data',
    },
});

export const uploadImage = (formData) => API.post('/admin/upload-image', formData, {
    headers: {
        'Content-Type': 'multipart/form-data',
    },
});

// DANGER: Purge Data
export const purgeSystemData = () => API.delete('/admin/purge-data');
export const upgradeDatabase = () => API.post('/admin/upgrade-db');
export const fetchKnowledge = (page = 1, type = '', search = '') => API.get(`/admin/knowledge?page=${page}&type=${type}&search=${search}`);
export const reprocessItem = (id) => API.post(`/admin/reprocess/${id}`);
export const deleteItem = (id) => API.delete(`/admin/knowledge/${id}`);
export const fetchStats = () => API.get('/admin/knowledge/stats');

// Smart Search API
export const searchNotices = (filters) => API.get('/notices/search', { params: filters });
export const getFilters = () => API.get('/notices/filters');

export default API;
