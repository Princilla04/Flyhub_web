import { API_ENDPOINTS } from '../config/apiConfig.js'

async function request(url, options = {}) {
  let response
  try {
    response = await fetch(url, options)
  } catch {
    throw new Error('Cannot connect to the application server. Please restart the application.')
  }

  const contentType = response.headers.get('content-type') || ''
  if (!contentType.includes('application/json')) {
    throw new Error(`The application API is unavailable on this port (HTTP ${response.status})`)
  }
  const data = await response.json()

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

export function loginAccount(email, password) {
  return request(API_ENDPOINTS.login, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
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

export function geocodeLocation(location) {
  return request(`${API_ENDPOINTS.geocode}?q=${encodeURIComponent(location)}`)
}

export function getUserById(id) {
  return request(API_ENDPOINTS.userById(id))
}

export function getProducts(sellerId) {
  return request(sellerId ? API_ENDPOINTS.productsBySeller(sellerId) : API_ENDPOINTS.products)
}

export function createOrder(order) {
  return request(API_ENDPOINTS.orders, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(order),
  })
}

export function getOrders(params) {
  const query = new URLSearchParams(params).toString()
  return request(`${API_ENDPOINTS.orders}?${query}`)
}

export function updateOrderStatus(orderId, sellerId, status, cancellationReason = '') {
  return request(API_ENDPOINTS.orderStatus(orderId), {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sellerId, status, cancellationReason }),
  })
}

export function getBuyerAddresses(buyerId) {
  return request(API_ENDPOINTS.buyerAddresses(buyerId))
}

export function saveBuyerAddress(buyerId, address) {
  return request(API_ENDPOINTS.buyerAddresses(buyerId), {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(address),
  })
}

export function getSellerAddresses(sellerId) { return request(API_ENDPOINTS.sellerAddresses(sellerId)) }
export function saveSellerAddress(sellerId, address) {
  return request(API_ENDPOINTS.sellerAddresses(sellerId), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(address) })
}
export function setSellerDefaultAddress(sellerId, addressId) {
  return request(API_ENDPOINTS.sellerDefaultAddress(sellerId, addressId), { method: 'PATCH' })
}

export function addProduct(product) {
  const body = new FormData()
  Object.entries(product).forEach(([key, value]) => {
    if (key === 'images') value.forEach((image) => body.append('images', image))
    else body.append(key, value)
  })
  return request(API_ENDPOINTS.products, {
    method: 'POST',
    body,
  })
}

export function deleteProduct(productId, sellerId) {
  return request(API_ENDPOINTS.productById(productId), {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sellerId }),
  })
}

export function updateProduct(productId, product) {
  const body = new FormData()
  Object.entries(product).forEach(([key, value]) => {
    if (key === 'images') value.forEach((image) => body.append('images', image))
    else body.append(key, value)
  })
  return request(API_ENDPOINTS.productById(productId), {
    method: 'PUT',
    body,
  })
}

export function checkApiHealth() {
  return request(API_ENDPOINTS.health)
}
