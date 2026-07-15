import { API_ENDPOINTS } from '../config/apiConfig.js'

async function request(url, options = {}) {
  const response = await fetch(url, options)
  const data = await response.json().catch(() => ({ message: 'Invalid server response' }))

  if (!response.ok) {
    throw new Error(data.message || 'API request failed')
  }

  return data
}

export function sendEmailOtp(email) {
  return request(API_ENDPOINTS.sendEmailOtp, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  })
}

export function verifyEmailOtp(email, code) {
  return request(API_ENDPOINTS.verifyEmail, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, code }),
  })
}

export function registerBuyer(buyer) {
  return request(API_ENDPOINTS.registerBuyer, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(buyer),
  })
}

export function registerSeller(seller) {
  const body = new FormData()
  Object.entries(seller).forEach(([key, value]) => {
    if (key !== 'role' && value !== null && value !== undefined) body.append(key, value)
  })

  return request(API_ENDPOINTS.registerSeller, {
    method: 'POST',
    body,
  })
}

export function getUsers() {
  return request(API_ENDPOINTS.users)
}

export function getUserById(id) {
  return request(API_ENDPOINTS.userById(id))
}

export function checkApiHealth() {
  return request(API_ENDPOINTS.health)
}
