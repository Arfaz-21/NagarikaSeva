import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:3000/api'
const SCHOLAR_API_BASE_URL = import.meta.env.VITE_SCHOLAR_API_BASE_URL || 'http://localhost:8000/api/v1'

const attachAuthInterceptors = (client) => {
  client.interceptors.request.use(
    (config) => {
      const token = localStorage.getItem('token')
      if (token) {
        config.headers.Authorization = `Bearer ${token}`
      }
      return config
    },
    (error) => Promise.reject(error)
  )

  client.interceptors.response.use(
    (response) => response,
    (error) => {
      if (error.response?.status === 401) {
        localStorage.removeItem('token')
        window.location.href = '/login'
      }
      return Promise.reject(error)
    }
  )
  return client
}

const api = attachAuthInterceptors(
  axios.create({
    baseURL: API_BASE_URL,
    headers: {
      'Content-Type': 'application/json',
    },
  })
)

const scholarApi = attachAuthInterceptors(
  axios.create({
    baseURL: SCHOLAR_API_BASE_URL,
    headers: {
      'Content-Type': 'application/json',
    },
  })
)

// Document Management APIs (FastAPI Scholarship backend)
export const documentAPI = {
  uploadDocument: (formData) => scholarApi.post('/documents/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  processDocument: (id) => scholarApi.post(`/documents/${id}/process`),
  confirmDocument: (id, data) => scholarApi.put(`/documents/${id}/confirm`, data),
  getExtraction: (id) => scholarApi.get(`/documents/${id}/extraction`),
  deleteDocument: (id) => scholarApi.delete(`/documents/${id}`),
}

// Scholarship APIs (FastAPI Scholarship backend)
export const scholarshipAPI = {
  getScholarships: () => scholarApi.get('/scholarships'),
  getEligibleScholarships: (params = {}) => scholarApi.get('/scholarships/eligible/check', { params }),
  getScholarshipDetails: (id) => scholarApi.get(`/scholarships/${id}`),
  getScholarshipChecklist: (id) => scholarApi.get(`/scholarships/${id}/checklist`),
  applyScholarship: (id) => scholarApi.post(`/scholarships/${id}/apply`),
}

// Certificate APIs
export const certificateAPI = {
  searchCertificates: (query) => api.get(`/certificates/search?q=${query}`),
  getCertificates: () => api.get('/certificates'),
  getCertificateDetails: (id) => api.get(`/certificates/${id}`),
  addUserCertificate: (data) => api.post('/user-certificates', data),
  getUserCertificates: () => api.get('/user-certificates'),
  getExpiringCertificates: () => api.get('/user-certificates/expiring')
}

// Schemes APIs
export const schemesAPI = {
  getSchemes: () => api.get('/schemes'),
  getStats: () => api.get('/schemes/stats'),
  getFeatured: () => api.get('/schemes/featured'),
  getSchemeDetails: (id) => api.get(`/schemes/${id}`),
  submitAssessment: (data) => api.post('/schemes/assessment', data),
  getRecommendations: () => api.get('/schemes/recommendations'),
  applyToScheme: (id) => api.post(`/schemes/apply`, { schemeId: id }),
  getApplications: () => api.get('/schemes/applications')
}

// Voice APIs
export const voiceAPI = {
  transcribe: (audioBlob) => {
    const formData = new FormData()
    formData.append('audio', audioBlob)
    return api.post('/voice/transcribe', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
  },
  speak: (text, language, signal) =>
    api.post('/voice/speak', { text, language }, { responseType: 'blob', signal, timeout: 12000 }),
  chat: (message, context = null, options = {}) =>
    api.post(
      '/voice/chat',
      {
        message,
        context,
        sessionId: options.sessionId,
        language: options.language,
      },
      {
        signal: options.signal,
        timeout: options.timeout || 70000,
      }
    ),
  health: () => api.get('/voice/health', { timeout: 5000 }),
  clearSession: (sessionId) => api.delete(`/voice/session/${encodeURIComponent(sessionId)}`),
  findCentres: (payload) => api.post('/voice/centres', payload),
}

export default api
