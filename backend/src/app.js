import cors from 'cors'
import express from 'express'
import mongoose from 'mongoose'
import { basename, join } from 'node:path'
import { createHash, randomBytes, randomInt, scryptSync, timingSafeEqual } from 'node:crypto'
import { unlink } from 'node:fs/promises'
import Buyer from './models/Buyer.js'
import EmailVerification from './models/EmailVerification.js'
import Product from './models/Product.js'
import Order from './models/Order.js'
import Seller from './models/Seller.js'
import { sellerDocumentUploads } from './middleware/sellerUploads.js'
import { productImageUploads } from './middleware/productUploads.js'
import { isEmailConfigured, sendVerificationEmail } from './services/emailService.js'

const app = express()

app.use(cors())
app.use(express.json())
app.use('/uploads/products', express.static(join(process.cwd(), 'uploads', 'products')))

app.get('/api/health', (_request, response) => {
  response.json({ success: true, message: 'Backend is connected and healthy' })
})

app.get('/api/users', async (_request, response, next) => {
  try {
    const [buyerRecords, sellerRecords] = await Promise.all([
      Buyer.find().sort({ createdAt: -1 }).lean(),
      Seller.find().sort({ createdAt: -1 }).lean(),
    ])
    const buyers = buyerRecords.map((buyer) => ({ ...buyer, role: 'buyer' }))
    const sellers = sellerRecords.map((seller) => ({ ...seller, role: 'seller' }))

    return response.json({
      success: true,
      counts: {
        buyers: buyers.length,
        sellers: sellers.length,
        total: buyers.length + sellers.length,
      },
      users: { buyers, sellers },
    })
  } catch (error) {
    return next(error)
  }
})

const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds))

function buildGeocodingQueries(input) {
  const cleaned = input.replace(/\s+/g, ' ').replace(/\s*,\s*/g, ', ').trim()
  const parts = cleaned.split(',').map((part) => part.trim()).filter(Boolean)
  const pincode = cleaned.match(/\b[1-9][0-9]{5}\b/)?.[0]
  const queries = [cleaned]

  for (let index = 1; index < parts.length - 1; index += 1) {
    queries.push(parts.slice(index).join(', '))
  }
  if (pincode) queries.push(`${pincode}, India`)

  return [...new Set(queries.map((candidate) => /\bindia\b/i.test(candidate) ? candidate : `${candidate}, India`))]
    .filter((candidate) => candidate.length >= 3)
    .slice(0, 5)
}

async function searchNominatim(query) {
  const url = new URL('https://nominatim.openstreetmap.org/search')
  url.search = new URLSearchParams({ q: query, format: 'jsonv2', addressdetails: '1', limit: '1', countrycodes: 'in' }).toString()
  const providerResponse = await fetch(url, {
    headers: { 'User-Agent': 'FlyHubMarketplace/1.0', Accept: 'application/json', 'Accept-Language': 'en' },
    signal: AbortSignal.timeout(10000),
  })
  if (!providerResponse.ok) throw new Error(`Geocoding provider returned ${providerResponse.status}`)
  return providerResponse.json()
}

app.get('/api/geocode', async (request, response, next) => {
  const query = request.query.q?.trim()
  if (!query || query.length < 3 || query.length > 250) {
    return response.status(400).json({ success: false, message: 'Enter a complete location to find its coordinates' })
  }

  try {
    const candidates = buildGeocodingQueries(query)
    for (let index = 0; index < candidates.length; index += 1) {
      if (index > 0) await wait(1100)
      const matches = await searchNominatim(candidates[index])
      if (!matches.length) continue
      return response.json({
        success: true,
        latitude: Number(matches[0].lat),
        longitude: Number(matches[0].lon),
        displayName: matches[0].display_name,
        matchedQuery: candidates[index],
        matchType: index === 0 ? 'exact' : 'approximate',
      })
    }
    return response.status(404).json({ success: false, message: 'This location is not available in the map database. Check the spelling or choose a nearby landmark.' })
  } catch (error) {
    if (error.name === 'TimeoutError') return response.status(504).json({ success: false, message: 'Location lookup timed out. Please try again.' })
    return next(error)
  }
})

app.get('/api/buyers/addresses', async (_request, response, next) => {
  try {
    const buyers = await Buyer.find()
      .select('name email deliveryLocation pincode latitude longitude addresses createdAt')
      .sort({ createdAt: -1 })
      .lean()

    return response.json({
      success: true,
      count: buyers.length,
      buyers: buyers.map((buyer) => ({
        buyerId: buyer._id,
        name: buyer.name,
        email: buyer.email,
        deliveryLocation: buyer.deliveryLocation,
        pincode: buyer.pincode,
        latitude: buyer.latitude,
        longitude: buyer.longitude,
        addresses: buyer.addresses || [],
        createdAt: buyer.createdAt,
      })),
    })
  } catch (error) {
    return next(error)
  }
})

app.get('/api/buyers/address', async (request, response, next) => {
  const email = request.query.email?.trim().toLowerCase()
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return response.status(400).json({ success: false, message: 'Provide a valid buyer email address' })
  }

  try {
    const buyer = await Buyer.findOne({ email })
      .select('name email deliveryLocation pincode latitude longitude addresses createdAt')
      .lean()

    if (!buyer) return response.status(404).json({ success: false, message: 'Buyer not found' })

    return response.json({
      success: true,
      buyer: {
        buyerId: buyer._id,
        name: buyer.name,
        email: buyer.email,
        deliveryLocation: buyer.deliveryLocation,
        pincode: buyer.pincode,
        latitude: buyer.latitude,
        longitude: buyer.longitude,
        addresses: buyer.addresses || [],
        createdAt: buyer.createdAt,
      },
    })
  } catch (error) {
    return next(error)
  }
})

app.get('/api/sellers/addresses', async (_request, response, next) => {
  try {
    const sellers = await Seller.find()
      .select('name email companyName pickupAddresses pickupLocation pincode createdAt')
      .sort({ createdAt: -1 })
      .lean()

    return response.json({
      success: true,
      count: sellers.length,
      sellers: sellers.map((seller) => ({
        sellerId: seller._id,
        name: seller.name,
        email: seller.email,
        companyName: seller.companyName,
        addresses: seller.pickupAddresses?.length
          ? seller.pickupAddresses
          : [{ label: 'Primary', addressLine: seller.pickupLocation, pincode: seller.pincode, isDefault: true }],
        createdAt: seller.createdAt,
      })),
    })
  } catch (error) {
    return next(error)
  }
})

app.get('/api/sellers/address', async (request, response, next) => {
  const email = request.query.email?.trim().toLowerCase()
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return response.status(400).json({ success: false, message: 'Provide a valid seller email address' })
  }

  try {
    const seller = await Seller.findOne({ email })
      .select('name email companyName pickupAddresses pickupLocation pincode createdAt')
      .lean()

    if (!seller) return response.status(404).json({ success: false, message: 'Seller not found' })

    return response.json({
      success: true,
      seller: {
        sellerId: seller._id,
        name: seller.name,
        email: seller.email,
        companyName: seller.companyName,
        addresses: seller.pickupAddresses?.length
          ? seller.pickupAddresses
          : [{ label: 'Primary', addressLine: seller.pickupLocation, pincode: seller.pincode, isDefault: true }],
        createdAt: seller.createdAt,
      },
    })
  } catch (error) {
    return next(error)
  }
})

app.get('/api/users/:id', async (request, response, next) => {
  const { id } = request.params

  if (!mongoose.isValidObjectId(id)) {
    return response.status(400).json({ success: false, message: 'Invalid user ID' })
  }

  try {
    const buyer = await Buyer.findById(id).lean()
    if (buyer) {
      return response.json({
        success: true,
        user: { ...buyer, role: 'buyer' },
      })
    }

    const seller = await Seller.findById(id).lean()
    if (seller) {
      return response.json({
        success: true,
        user: { ...seller, role: 'seller' },
      })
    }

    return response.status(404).json({ success: false, message: 'User not found' })
  } catch (error) {
    return next(error)
  }
})

app.get('/api/buyers/:id/addresses', async (request, response, next) => {
  if (!mongoose.isValidObjectId(request.params.id)) return response.status(400).json({ success: false, message: 'Invalid buyer ID' })
  try {
    const buyer = await Buyer.findById(request.params.id).select('addresses').lean()
    if (!buyer) return response.status(404).json({ success: false, message: 'Buyer not found' })
    return response.json({ success: true, addresses: buyer.addresses || [] })
  } catch (error) { return next(error) }
})

app.post('/api/buyers/:id/addresses', async (request, response, next) => {
  const { label, recipientName, phone, addressLine, city, state, pincode, latitude, longitude, isDefault } = request.body
  if (!mongoose.isValidObjectId(request.params.id) || !recipientName?.trim() || !addressLine?.trim() || !city?.trim() || !state?.trim() || !/^[6-9][0-9]{9}$/.test(phone || '') || !/^[1-9][0-9]{5}$/.test(pincode || '')) {
    return response.status(400).json({ success: false, message: 'Enter complete and valid address details' })
  }
  try {
    const buyer = await Buyer.findById(request.params.id)
    if (!buyer) return response.status(404).json({ success: false, message: 'Buyer not found' })
    if (isDefault || !buyer.addresses.length) buyer.addresses.forEach((address) => { address.isDefault = false })
    buyer.addresses.push({ label: label?.trim() || 'Home', recipientName: recipientName.trim(), phone, addressLine: addressLine.trim(), city: city.trim(), state: state.trim(), pincode, latitude, longitude, isDefault: Boolean(isDefault) || !buyer.addresses.length })
    await buyer.save()
    return response.status(201).json({ success: true, message: 'Address saved', addresses: buyer.addresses })
  } catch (error) { return next(error) }
})

app.get('/api/sellers/:id/addresses', async (request, response, next) => {
  if (!mongoose.isValidObjectId(request.params.id)) return response.status(400).json({ success: false, message: 'Invalid seller ID' })
  try {
    const seller = await Seller.findById(request.params.id).select('pickupAddresses pickupLocation pincode').lean()
    if (!seller) return response.status(404).json({ success: false, message: 'Seller not found' })
    const addresses = seller.pickupAddresses?.length ? seller.pickupAddresses : [{ _id: 'legacy', label: 'Primary', addressLine: seller.pickupLocation, city: '', state: '', pincode: seller.pincode, isDefault: true }]
    return response.json({ success: true, addresses })
  } catch (error) { return next(error) }
})

app.post('/api/sellers/:id/addresses', async (request, response, next) => {
  const { label, addressLine, city, state, pincode, latitude, longitude, isDefault } = request.body
  if (!mongoose.isValidObjectId(request.params.id) || !addressLine?.trim() || !city?.trim() || !state?.trim() || !/^[1-9][0-9]{5}$/.test(pincode || '')) {
    return response.status(400).json({ success: false, message: 'Enter a complete and valid pickup address' })
  }
  try {
    const seller = await Seller.findById(request.params.id)
    if (!seller) return response.status(404).json({ success: false, message: 'Seller not found' })
    if (!seller.pickupAddresses.length) seller.pickupAddresses.push({ label: 'Primary', addressLine: seller.pickupLocation, city: '', state: '', pincode: seller.pincode, isDefault: !isDefault })
    if (isDefault) seller.pickupAddresses.forEach((address) => { address.isDefault = false })
    seller.pickupAddresses.push({ label: label?.trim() || 'Other', addressLine: addressLine.trim(), city: city.trim(), state: state.trim(), pincode, latitude, longitude, isDefault: Boolean(isDefault) })
    await seller.save()
    return response.status(201).json({ success: true, message: 'Pickup address saved', addresses: seller.pickupAddresses })
  } catch (error) { return next(error) }
})

app.patch('/api/sellers/:id/addresses/:addressId/default', async (request, response, next) => {
  if (!mongoose.isValidObjectId(request.params.id) || !mongoose.isValidObjectId(request.params.addressId)) return response.status(400).json({ success: false, message: 'Invalid address' })
  try {
    const seller = await Seller.findById(request.params.id)
    if (!seller) return response.status(404).json({ success: false, message: 'Seller not found' })
    const selected = seller.pickupAddresses.id(request.params.addressId)
    if (!selected) return response.status(404).json({ success: false, message: 'Pickup address not found' })
    seller.pickupAddresses.forEach((address) => { address.isDefault = String(address._id) === request.params.addressId })
    seller.pickupLocation = `${selected.addressLine}, ${selected.city}, ${selected.state}`
    seller.pincode = selected.pincode
    await seller.save()
    return response.json({ success: true, message: 'Default pickup address changed', addresses: seller.pickupAddresses })
  } catch (error) { return next(error) }
})

app.get('/api/products', async (request, response, next) => {
  try {
    const filter = request.query.sellerId && mongoose.isValidObjectId(request.query.sellerId)
      ? { sellerId: request.query.sellerId }
      : {}
    const products = await Product.find(filter).sort({ createdAt: -1 }).lean()
    return response.json({ success: true, count: products.length, products })
  } catch (error) {
    return next(error)
  }
})

app.post('/api/orders', async (request, response, next) => {
  const { buyerId, items, deliveryAddress, addressLine, city, state, recipientName, phone, pincode, latitude, longitude, deliveryInstructions, paymentMethod, saveAddress = true } = request.body
  if (!mongoose.isValidObjectId(buyerId) || !Array.isArray(items) || !items.length || !deliveryAddress?.trim() || !recipientName?.trim()) {
    return response.status(400).json({ success: false, message: 'Cart items and complete delivery details are required' })
  }
  if (!/^[6-9][0-9]{9}$/.test(phone || '')) return response.status(400).json({ success: false, message: 'Enter a valid 10-digit mobile number' })
  if (!/^[1-9][0-9]{5}$/.test(pincode || '')) return response.status(400).json({ success: false, message: 'Enter a valid 6-digit PIN code' })
  if (paymentMethod !== 'cod') return response.status(400).json({ success: false, message: 'Select an available payment method' })

  try {
    const buyer = await Buyer.exists({ _id: buyerId })
    if (!buyer) return response.status(404).json({ success: false, message: 'Buyer account not found' })

    const requestedItems = new Map()
    for (const item of items) {
      if (!mongoose.isValidObjectId(item.productId)) return response.status(400).json({ success: false, message: 'Invalid product in cart' })
      const quantity = Math.min(99, Math.max(1, Number.parseInt(item.quantity, 10) || 1))
      requestedItems.set(String(item.productId), quantity)
    }
    const products = await Product.find({ _id: { $in: [...requestedItems.keys()] } }).lean()
    if (products.length !== requestedItems.size) return response.status(409).json({ success: false, message: 'One or more products are no longer available' })

    const orderItems = products.map((product) => ({
      productId: product._id,
      sellerId: product.sellerId,
      name: product.name,
      price: product.price,
      quantity: requestedItems.get(String(product._id)),
      imageUrl: product.imageUrls[0] || '',
      weight: product.weight,
      weightUnit: product.weightUnit,
    }))
    const total = orderItems.reduce((sum, item) => sum + item.price * item.quantity, 0)
    const order = await Order.create({ buyerId, items: orderItems, deliveryAddress: deliveryAddress.trim(), recipientName: recipientName.trim(), phone, pincode, latitude, longitude, deliveryInstructions: deliveryInstructions?.trim() || '', paymentMethod, total })
    if (saveAddress && addressLine?.trim() && city?.trim() && state?.trim()) {
      const buyerRecord = await Buyer.findById(buyerId)
      const duplicate = buyerRecord.addresses.some((address) => address.addressLine.toLowerCase() === addressLine.trim().toLowerCase() && address.pincode === pincode)
      if (!duplicate) {
        if (!buyerRecord.addresses.length) buyerRecord.addresses.forEach((address) => { address.isDefault = false })
        buyerRecord.addresses.push({ label: buyerRecord.addresses.length ? 'Other' : 'Home', recipientName: recipientName.trim(), phone, addressLine: addressLine.trim(), city: city.trim(), state: state.trim(), pincode, latitude, longitude, isDefault: !buyerRecord.addresses.length })
        await buyerRecord.save()
      }
    }
    return response.status(201).json({ success: true, message: 'Order placed successfully', order })
  } catch (error) {
    return next(error)
  }
})

app.get('/api/orders', async (request, response, next) => {
  const { buyerId, sellerId } = request.query
  if (buyerId && !mongoose.isValidObjectId(buyerId)) return response.status(400).json({ success: false, message: 'Invalid buyer ID' })
  if (sellerId && !mongoose.isValidObjectId(sellerId)) return response.status(400).json({ success: false, message: 'Invalid seller ID' })
  if (!buyerId && !sellerId) return response.status(400).json({ success: false, message: 'Buyer or seller ID is required' })
  try {
    const filter = buyerId ? { buyerId } : { 'items.sellerId': sellerId }
    const orders = await Order.find(filter).sort({ createdAt: -1 }).lean()
    return response.json({ success: true, orders })
  } catch (error) {
    return next(error)
  }
})

app.get('/api/fulfillments', async (request, response, next) => {
  const allowedStatuses = ['placed', 'confirmed', 'shipped', 'delivered', 'cancelled']
  const requestedStatus = request.query.status
  if (requestedStatus && !allowedStatuses.includes(requestedStatus)) {
    return response.status(400).json({ success: false, message: 'Invalid fulfillment status' })
  }

  try {
    const orderFilter = requestedStatus ? { status: requestedStatus } : {}
    const orders = await Order.find(orderFilter).sort({ createdAt: -1 }).lean()
    const sellerIds = [...new Set(orders.flatMap((order) => order.items.map((item) => String(item.sellerId))))]
    const sellers = await Seller.find({ _id: { $in: sellerIds } })
      .select('name companyName pickupAddresses pickupLocation pincode')
      .lean()
    const sellersById = new Map(sellers.map((seller) => [String(seller._id), seller]))

    const fulfillments = orders.flatMap((order) => {
      const itemsBySeller = order.items.reduce((groups, item) => {
        const sellerId = String(item.sellerId)
        if (!groups[sellerId]) groups[sellerId] = []
        groups[sellerId].push(item)
        return groups
      }, {})

      return Object.entries(itemsBySeller).flatMap(([sellerId, items]) => {
        const seller = sellersById.get(sellerId)
        if (!seller) return []
        const pickupAddress = seller.pickupAddresses?.find((address) => address.isDefault)
          || seller.pickupAddresses?.[0]
          || { label: 'Primary', addressLine: seller.pickupLocation, city: '', state: '', pincode: seller.pincode }

        return [{
          fulfillmentId: `${order._id}:${sellerId}`,
          orderId: order._id,
          sellerId,
          status: order.status,
          createdAt: order.createdAt,
          pickup: {
            sellerName: seller.companyName || seller.name,
            label: pickupAddress.label,
            addressLine: pickupAddress.addressLine,
            city: pickupAddress.city,
            state: pickupAddress.state,
            pincode: pickupAddress.pincode,
            latitude: pickupAddress.latitude ?? seller.latitude,
            longitude: pickupAddress.longitude ?? seller.longitude,
          },
          delivery: {
            buyerId: order.buyerId,
            recipientName: order.recipientName,
            phone: order.phone,
            addressLine: order.deliveryAddress,
            pincode: order.pincode,
            latitude: order.latitude,
            longitude: order.longitude,
            instructions: order.deliveryInstructions,
          },
          packages: items.map((item) => ({
            productId: item.productId,
            name: item.name,
            quantity: item.quantity,
            weight: item.weight,
            weightUnit: item.weightUnit,
          })),
          payment: { method: order.paymentMethod, status: order.paymentStatus },
        }]
      })
    })

    return response.json({ success: true, count: fulfillments.length, fulfillments })
  } catch (error) {
    return next(error)
  }
})

app.get('/api/orders/:id/fulfillment', async (request, response, next) => {
  const { sellerId } = request.query
  if (!mongoose.isValidObjectId(request.params.id) || !mongoose.isValidObjectId(sellerId)) {
    return response.status(400).json({ success: false, message: 'Valid order and seller IDs are required' })
  }

  try {
    const order = await Order.findOne({ _id: request.params.id, 'items.sellerId': sellerId }).lean()
    if (!order) return response.status(404).json({ success: false, message: 'Order not found for this seller' })

    const seller = await Seller.findById(sellerId).select('name companyName pickupAddresses pickupLocation pincode').lean()
    if (!seller) return response.status(404).json({ success: false, message: 'Seller not found' })
    const pickupAddress = seller.pickupAddresses?.find((address) => address.isDefault)
      || seller.pickupAddresses?.[0]
      || { label: 'Primary', addressLine: seller.pickupLocation, city: '', state: '', pincode: seller.pincode }
    const packages = order.items.filter((item) => String(item.sellerId) === sellerId)

    return response.json({
      success: true,
      fulfillment: {
        orderId: order._id,
        status: order.status,
        pickup: {
          sellerId: seller._id,
          sellerName: seller.companyName || seller.name,
          label: pickupAddress.label,
          addressLine: pickupAddress.addressLine,
          city: pickupAddress.city,
          state: pickupAddress.state,
          pincode: pickupAddress.pincode,
          latitude: pickupAddress.latitude ?? seller.latitude,
          longitude: pickupAddress.longitude ?? seller.longitude,
        },
        delivery: {
          buyerId: order.buyerId,
          recipientName: order.recipientName,
          phone: order.phone,
          addressLine: order.deliveryAddress,
          pincode: order.pincode,
          latitude: order.latitude,
          longitude: order.longitude,
          instructions: order.deliveryInstructions,
        },
        packages: packages.map((item) => ({ productId: item.productId, name: item.name, quantity: item.quantity, weight: item.weight, weightUnit: item.weightUnit })),
        payment: { method: order.paymentMethod, status: order.paymentStatus },
      },
    })
  } catch (error) {
    return next(error)
  }
})

app.patch('/api/orders/:id/status', async (request, response, next) => {
  const { sellerId, status, cancellationReason } = request.body
  const allowedStatuses = ['confirmed', 'shipped', 'delivered', 'cancelled']
  if (!mongoose.isValidObjectId(request.params.id) || !mongoose.isValidObjectId(sellerId) || !allowedStatuses.includes(status)) {
    return response.status(400).json({ success: false, message: 'Invalid order status request' })
  }
  if (status === 'cancelled' && (!cancellationReason?.trim() || cancellationReason.trim().length < 5)) {
    return response.status(400).json({ success: false, message: 'Provide a cancellation reason of at least 5 characters' })
  }
  try {
    const order = await Order.findOneAndUpdate({ _id: request.params.id, 'items.sellerId': sellerId }, { status, cancellationReason: status === 'cancelled' ? cancellationReason.trim() : '' }, { new: true, runValidators: true })
    if (!order) return response.status(404).json({ success: false, message: 'Order not found for this seller' })
    return response.json({ success: true, message: 'Order status updated', order })
  } catch (error) {
    return next(error)
  }
})

app.post('/api/products', productImageUploads, async (request, response, next) => {
  const { sellerId, name, category, description, additionalInformation, price, weight, weightUnit } = request.body
  const removeProductUploads = () => Promise.all((request.files || []).map((file) => unlink(file.path).catch(() => {})))

  if (!mongoose.isValidObjectId(sellerId) || !name?.trim() || !category?.trim() || !description?.trim() || price === undefined || weight === undefined || !weightUnit) {
    await removeProductUploads()
    return response.status(400).json({ success: false, message: 'All product fields are required' })
  }

  if (!request.files?.length || request.files.length > 3) {
    await removeProductUploads()
    return response.status(400).json({ success: false, message: 'Upload between 1 and 3 product images' })
  }

  const numericPrice = Number(price)
  const numericWeight = Number(weight)
  if (!Number.isFinite(numericPrice) || numericPrice < 0) {
    await removeProductUploads()
    return response.status(400).json({ success: false, message: 'Enter a valid product price' })
  }
  if (!Number.isFinite(numericWeight) || numericWeight <= 0) {
    await removeProductUploads()
    return response.status(400).json({ success: false, message: 'Enter a valid product weight in kilograms' })
  }
  if (!['kg', 'g', 'mg', 'lb', 'oz'].includes(weightUnit)) {
    await removeProductUploads()
    return response.status(400).json({ success: false, message: 'Select a valid product weight unit' })
  }

  try {
    const seller = await Seller.findById(sellerId)
    if (!seller) {
      await removeProductUploads()
      return response.status(404).json({ success: false, message: 'Seller not found' })
    }

    const product = await Product.create({
      sellerId: seller.id,
      sellerName: seller.companyName || seller.name,
      name: name.trim(),
      category: category.trim(),
      description: description.trim(),
      additionalInformation: additionalInformation?.trim() || '',
      price: numericPrice,
      weight: numericWeight,
      weightUnit,
      imageUrls: request.files.map((file) => `/uploads/products/${file.filename}`),
    })
    return response.status(201).json({ success: true, message: 'Product added successfully', product })
  } catch (error) {
    await removeProductUploads()
    return next(error)
  }
})

app.delete('/api/products/:id', async (request, response, next) => {
  const { id } = request.params
  const { sellerId } = request.body

  if (!mongoose.isValidObjectId(id) || !mongoose.isValidObjectId(sellerId)) {
    return response.status(400).json({ success: false, message: 'Invalid product or seller ID' })
  }

  try {
    const product = await Product.findOne({ _id: id, sellerId })
    if (!product) return response.status(404).json({ success: false, message: 'Product not found or not owned by this seller' })

    await Product.deleteOne({ _id: product._id })
    await Promise.all(product.imageUrls.map((url) => unlink(join(process.cwd(), 'uploads', 'products', basename(url))).catch(() => {})))
    return response.json({ success: true, message: 'Product deleted successfully' })
  } catch (error) {
    return next(error)
  }
})

app.put('/api/products/:id', productImageUploads, async (request, response, next) => {
  const { id } = request.params
  const { sellerId, name, category, description, additionalInformation, price, weight, weightUnit } = request.body
  const removeNewUploads = () => Promise.all((request.files || []).map((file) => unlink(file.path).catch(() => {})))

  if (!mongoose.isValidObjectId(id) || !mongoose.isValidObjectId(sellerId) || !name?.trim() || !category?.trim() || !description?.trim() || price === undefined || weight === undefined || !weightUnit) {
    await removeNewUploads()
    return response.status(400).json({ success: false, message: 'All product fields are required' })
  }

  const numericPrice = Number(price)
  const numericWeight = Number(weight)
  if (!Number.isFinite(numericPrice) || numericPrice < 0) {
    await removeNewUploads()
    return response.status(400).json({ success: false, message: 'Enter a valid product price' })
  }
  if (!Number.isFinite(numericWeight) || numericWeight <= 0) {
    await removeNewUploads()
    return response.status(400).json({ success: false, message: 'Enter a valid product weight in kilograms' })
  }
  if (!['kg', 'g', 'mg', 'lb', 'oz'].includes(weightUnit)) {
    await removeNewUploads()
    return response.status(400).json({ success: false, message: 'Select a valid product weight unit' })
  }

  try {
    const product = await Product.findOne({ _id: id, sellerId })
    if (!product) {
      await removeNewUploads()
      return response.status(404).json({ success: false, message: 'Product not found or not owned by this seller' })
    }
    const previousImageUrls = [...product.imageUrls]
    product.name = name.trim()
    product.category = category.trim()
    product.description = description.trim()
    product.additionalInformation = additionalInformation?.trim() || ''
    product.price = numericPrice
    product.weight = numericWeight
    product.weightUnit = weightUnit
    if (request.files?.length) product.imageUrls = request.files.map((file) => `/uploads/products/${file.filename}`)
    await product.save()
    if (request.files?.length) {
      await Promise.all(previousImageUrls.map((url) => unlink(join(process.cwd(), 'uploads', 'products', basename(url))).catch(() => {})))
    }
    return response.json({ success: true, message: 'Product updated successfully', product })
  } catch (error) {
    await removeNewUploads()
    return next(error)
  }
})

app.post('/api/auth/send-email-otp', async (request, response, next) => {
  const normalizedEmail = request.body.email?.trim().toLowerCase()

  if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return response.status(400).json({ success: false, message: 'Enter a valid email address' })
  }

  if (!isEmailConfigured()) {
    return response.status(503).json({ success: false, message: 'Email verification is not configured yet' })
  }

  try {
    const existingAccounts = await Promise.all([
      Buyer.exists({ email: normalizedEmail }),
      Seller.exists({ email: normalizedEmail }),
    ])
    if (existingAccounts.some(Boolean)) {
      return response.status(409).json({ success: false, message: 'An account with this email already exists' })
    }

    const code = String(randomInt(100000, 1000000))
    const codeHash = createHash('sha256').update(code).digest('hex')
    await EmailVerification.findOneAndUpdate(
      { email: normalizedEmail },
      { codeHash, expiresAt: new Date(Date.now() + 10 * 60 * 1000), attempts: 0, verified: false },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    )
    await sendVerificationEmail({ email: normalizedEmail, name: 'Marketplace user', code })

    return response.json({ success: true, message: `Verification code sent to ${normalizedEmail}` })
  } catch (error) {
    return next(error)
  }
})

app.post('/api/auth/login', async (request, response, next) => {
  const normalizedEmail = request.body.email?.trim().toLowerCase()
  const { password } = request.body

  if (!normalizedEmail || !password) {
    return response.status(400).json({ success: false, message: 'Email and password are required' })
  }

  try {
    let role = 'buyer'
    let account = await Buyer.findOne({ email: normalizedEmail }).select('+passwordHash +passwordSalt')
    if (!account) {
      role = 'seller'
      account = await Seller.findOne({ email: normalizedEmail }).select('+passwordHash +passwordSalt')
    }

    if (!account) return response.status(401).json({ success: false, message: 'Invalid email or password' })
    const submittedHash = scryptSync(password, account.passwordSalt, 64)
    const storedHash = Buffer.from(account.passwordHash, 'hex')
    if (storedHash.length !== submittedHash.length || !timingSafeEqual(storedHash, submittedHash)) {
      return response.status(401).json({ success: false, message: 'Invalid email or password' })
    }

    return response.json({
      success: true,
      message: 'Login successful',
      user: { id: account.id, name: account.name, email: account.email, role },
    })
  } catch (error) {
    return next(error)
  }
})

const registerAccount = (role) => async (request, response, next) => {
  const { name, email, password, deliveryAddress, pickupLocation, pincode, latitude, longitude, bankName, accountNumber, ifscCode, companyName, companyPan, companyGstNumber, legalAccepted } = request.body
  const normalizedEmail = email?.trim().toLowerCase()
  const uploadedFiles = Object.values(request.files || {}).flat()
  const removeUploads = () => Promise.all(uploadedFiles.map((file) => unlink(file.path).catch(() => {})))
  const fail = async (status, message) => {
    await removeUploads()
    return response.status(status).json({ success: false, message })
  }

  const accountLocation = role === 'seller' ? pickupLocation : deliveryAddress
  if (!name?.trim() || !normalizedEmail || !password || !accountLocation?.trim() || !pincode?.trim()) {
    return fail(400, 'All fields are required')
  }

  const acceptedLegalPolicies = legalAccepted === true || legalAccepted === 'true'
  if (!acceptedLegalPolicies) {
    return fail(400, 'You must accept the Terms and Conditions and Privacy Policy')
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return fail(400, 'Enter a valid email address')
  }

  if (password.length < 8) {
    return fail(400, 'Password must be at least 8 characters')
  }

  if (!/^[1-9][0-9]{5}$/.test(pincode.trim())) {
    return fail(400, 'Enter a valid 6-digit Indian PIN code')
  }

  if (role === 'seller') {
    const bankDocument = request.files?.bankDocument?.[0]
    const companyPanCard = request.files?.companyPanCard?.[0]
    const kycDocument = request.files?.kycDocument?.[0]
    if (!bankName?.trim() || !accountNumber?.trim() || !ifscCode?.trim() || !companyName?.trim() || !companyPan?.trim() || !companyGstNumber?.trim() || !bankDocument || !companyPanCard || !kycDocument) {
      return fail(400, 'All bank, company, KYC, and document fields are required')
    }
    if (!/^\d{9,18}$/.test(accountNumber.trim())) return fail(400, 'Enter a valid bank account number')
    if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifscCode.trim().toUpperCase())) return fail(400, 'Enter a valid IFSC code')
    if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(companyPan.trim().toUpperCase())) return fail(400, 'Enter a valid company PAN')
    if (!/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(companyGstNumber.trim().toUpperCase())) return fail(400, 'Enter a valid GST number')
  }

  const existingAccounts = await Promise.all([
    Buyer.exists({ email: normalizedEmail }),
    Seller.exists({ email: normalizedEmail }),
  ])

  if (existingAccounts.some(Boolean)) {
    return fail(409, 'An account with this email already exists')
  }

  const verifiedEmail = await EmailVerification.exists({ email: normalizedEmail, verified: true })
  if (!verifiedEmail) {
    return fail(403, 'Your email verification has expired. Please verify your email again.')
  }

  const passwordSalt = randomBytes(16).toString('hex')
  const passwordHash = scryptSync(password, passwordSalt, 64).toString('hex')
  try {
    const AccountModel = role === 'buyer' ? Buyer : Seller
    const account = await AccountModel.create({
      name: name.trim(),
      email: normalizedEmail,
      ...(role === 'seller'
        ? {
            pickupLocation: pickupLocation.trim(),
            latitude,
            longitude,
            pickupAddresses: [{ label: 'Primary', addressLine: pickupLocation.trim(), city: '', state: '', pincode: pincode.trim(), latitude, longitude, isDefault: true }],
            bankName: bankName.trim(),
            accountNumber: accountNumber.trim(),
            ifscCode: ifscCode.trim().toUpperCase(),
            bankDocumentPath: request.files.bankDocument[0].path,
            companyName: companyName.trim(),
            companyPan: companyPan.trim().toUpperCase(),
            companyGstNumber: companyGstNumber.trim().toUpperCase(),
            companyPanCardPath: request.files.companyPanCard[0].path,
            kycDocumentPath: request.files.kycDocument[0].path,
          }
        : {
            deliveryLocation: deliveryAddress.trim(),
            pincode: pincode.trim(),
            latitude,
            longitude,
          }),
      ...(role === 'seller' ? { pincode: pincode.trim() } : {}),
      emailVerified: true,
      passwordHash,
      passwordSalt,
      termsAcceptedAt: new Date(),
      privacyAcceptedAt: new Date(),
    })
    await EmailVerification.deleteOne({ email: normalizedEmail })

    return response.status(201).json({
      success: true,
      message: `${role === 'buyer' ? 'Buyer' : 'Seller'} account created successfully`,
      user: {
        id: account.id,
        name: account.name,
        email: account.email,
        role,
        ...(role === 'seller'
          ? { pickupLocation: account.pickupLocation, pincode: account.pincode }
          : { deliveryLocation: account.deliveryLocation, pincode: account.pincode }),
      },
    })
  } catch (error) {
    await removeUploads()
    if (error.code === 11000) {
      return response.status(409).json({ success: false, message: 'An account with this email already exists' })
    }
    return next(error)
  }
}

app.post('/api/auth/register/buyer', registerAccount('buyer'))
app.post('/api/auth/register/seller', sellerDocumentUploads, registerAccount('seller'))

app.post('/api/auth/verify-email', async (request, response, next) => {
  const normalizedEmail = request.body.email?.trim().toLowerCase()
  const code = request.body.code?.trim()

  if (!normalizedEmail || !/^\d{6}$/.test(code || '')) {
    return response.status(400).json({ success: false, message: 'Enter your email and the 6-digit code' })
  }

  try {
    const verification = await EmailVerification.findOne({ email: normalizedEmail }).select('+codeHash +expiresAt +attempts')

    if (!verification) return response.status(404).json({ success: false, message: 'Request a verification code first' })
    if (verification.verified) return response.json({ success: true, message: 'Email is already verified' })
    if (verification.attempts >= 5) return response.status(429).json({ success: false, message: 'Too many incorrect attempts. Request a new code.' })
    if (!verification.expiresAt || verification.expiresAt < new Date()) return response.status(410).json({ success: false, message: 'Verification code has expired. Request a new code.' })

    const submittedHash = createHash('sha256').update(code).digest('hex')
    if (submittedHash !== verification.codeHash) {
      verification.attempts += 1
      await verification.save()
      return response.status(400).json({ success: false, message: 'Incorrect verification code' })
    }

    verification.verified = true
    verification.codeHash = createHash('sha256').update(randomBytes(32)).digest('hex')
    verification.attempts = 0
    // Keep a successful verification available while the user completes the
    // longer seller-registration form and uploads their documents.
    verification.expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000)
    await verification.save()

    return response.json({ success: true, message: 'Email verified successfully' })
  } catch (error) {
    return next(error)
  }
})

app.use((error, _request, response, _next) => {
  console.error(error)
  response.status(500).json({ success: false, message: 'Something went wrong on the server' })
})

app.use((request, response) => {
  response.status(404).json({ success: false, message: `Route not found: ${request.method} ${request.path}` })
})

export default app
