import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api'

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Request interceptor - add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

// Response interceptor - handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

// Scholarship APIs
export const scholarshipAPI = {
  uploadDocument: (formData) => api.post('/scholarships/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  processOCR: (fileId) => api.post(`/scholarships/ocr`, { fileId }),
  getScholarships: () => api.get('/scholarships'),
  getEligibleScholarships: () => api.get('/scholarships/eligible'),
  getScholarshipDetails: (id) => api.get(`/scholarships/${id}`),
  applyScholarship: (id) => api.post(`/scholarships/apply`, { scholarshipId: id }),
  getAutofillPreview: (userId) => api.get(`/scholarships/autofill-preview?userId=${userId}`)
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
  speak: (text, language) => api.post('/voice/speak', { text, language }),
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