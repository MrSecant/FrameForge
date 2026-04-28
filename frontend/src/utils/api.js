import axios from 'axios'

const api = axios.create({ baseURL: '/api' })

export const generateVideo = (formData) =>
  api.post('/generate', formData, { headers: { 'Content-Type': 'multipart/form-data' } })

export const getJob = (jobId) => api.get(`/jobs/${jobId}`)
export const listJobs = (limit = 20) => api.get(`/jobs?limit=${limit}`)
export const deleteJob = (jobId) => api.delete(`/jobs/${jobId}`)
export const getHealth = () => api.get('/health')

export default api
