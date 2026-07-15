export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api'

export const API_ENDPOINTS = {
  sendEmailOtp: `${API_BASE_URL}/auth/send-email-otp`,
  verifyEmail: `${API_BASE_URL}/auth/verify-email`,
  registerBuyer: `${API_BASE_URL}/auth/register/buyer`,
  registerSeller: `${API_BASE_URL}/auth/register/seller`,
  users: `${API_BASE_URL}/users`,
  userById: (id) => `${API_BASE_URL}/users/${encodeURIComponent(id)}`,
  health: `${API_BASE_URL}/health`,
}

.0