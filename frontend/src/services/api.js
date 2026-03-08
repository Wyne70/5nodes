import axios from 'axios';

const API_BASE_URL = 'http://localhost:5001/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

export const graphAPI = {
  getAllNodes: () => api.get('/graph'),
  createNode: (data) => api.post('/nodes', data),
  updateNode: (id, data) => api.put(`/nodes/${id}`, data),
  createRelationship: (data) => api.post('/relationships', data),
  deleteNode: (id) => api.delete(`/nodes/${id}`),
  deleteRelationship: (id) => api.delete(`/relationships/${id}`),
  searchNodes: (query) => api.get(`/search?query=${query}`),
  getNodeDetails: (id) => api.get(`/nodes/${id}`)
};
