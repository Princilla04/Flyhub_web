export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5050/api'
export const ASSET_BASE_URL = API_BASE_URL.replace(/\/api\/?$/, '')

export const API_ENDPOINTS = {
  sendEmailOtp: `${API_BASE_URL}/auth/send-email-otp`,
  verifyEmail: `${API_BASE_URL}/auth/verify-email`,
  login: `${API_BASE_URL}/auth/login`,
  registerBuyer: `${API_BASE_URL}/auth/register/buyer`,
  registerSeller: `${API_BASE_URL}/auth/register/seller`,
  users: `${API_BASE_URL}/users`,
  userById: (id) => `${API_BASE_URL}/users/${encodeURIComponent(id)}`,
  products: `${API_BASE_URL}/products`,
  orders: `${API_BASE_URL}/orders`,
  orderStatus: (id) => `${API_BASE_URL}/orders/${encodeURIComponent(id)}/status`,
  buyerAddresses: (id) => `${API_BASE_URL}/buyers/${encodeURIComponent(id)}/addresses`,
  sellerAddresses: (id) => `${API_BASE_URL}/sellers/${encodeURIComponent(id)}/addresses`,
  sellerDefaultAddress: (sellerId, addressId) => `${API_BASE_URL}/sellers/${encodeURIComponent(sellerId)}/addresses/${encodeURIComponent(addressId)}/default`,
  productsBySeller: (sellerId) => `${API_BASE_URL}/products?sellerId=${encodeURIComponent(sellerId)}`,
  productById: (id) => `${API_BASE_URL}/products/${encodeURIComponent(id)}`,
  health: `${API_BASE_URL}/health`,
  geocode: `${API_BASE_URL}/geocode`,
}
