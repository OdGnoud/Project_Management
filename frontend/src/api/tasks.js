import axios from 'axios';

const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || '/api',
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('projectToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const getTaskOptions = async () => {
  const { data } = await api.get('/tasks/options');
  return data;
};

export const getTasks = async (params) => {
  const { data } = await api.get('/tasks', { params });
  return data;
};

export const getTask = async (id) => {
  const { data } = await api.get(`/tasks/${id}`);
  return data;
};

export const createTask = async (values) => {
  const { data } = await api.post('/tasks', values);
  return data;
};

export const updateTask = async (id, values) => {
  const { data } = await api.patch(`/tasks/${id}`, values);
  return data;
};

export const updateTaskStatus = async (id, status) => {
  const { data } = await api.patch(`/tasks/${id}/status`, { status });
  return data;
};

export const assignTask = async (id, assignee) => {
  const { data } = await api.patch(`/tasks/${id}/assignee`, { assignee: assignee || null });
  return data;
};

export const deleteTask = async (id) => {
  const { data } = await api.delete(`/tasks/${id}`);
  return data;
};
