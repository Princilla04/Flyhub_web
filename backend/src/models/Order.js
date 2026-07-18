import mongoose from 'mongoose'

const orderItemSchema = new mongoose.Schema({
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  sellerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Seller', required: true },
  name: { type: String, required: true, trim: true },
  price: { type: Number, required: true, min: 0 },
  quantity: { type: Number, required: true, min: 1, max: 99 },
  imageUrl: { type: String, default: '' },
  weight: { type: Number, min: 0.001 },
  weightUnit: { type: String, enum: ['kg', 'g', 'mg', 'lb', 'oz'] },
}, { _id: false })

const orderSchema = new mongoose.Schema({
  buyerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Buyer', required: true, index: true },
  items: { type: [orderItemSchema], required: true, validate: [(items) => items.length > 0, 'Order requires at least one item'] },
  deliveryAddress: { type: String, required: true, trim: true },
  recipientName: { type: String, required: true, trim: true },
  phone: { type: String, required: true, trim: true, match: /^[6-9][0-9]{9}$/ },
  pincode: { type: String, required: true, trim: true, match: /^[1-9][0-9]{5}$/ },
  latitude: { type: Number, min: -90, max: 90 },
  longitude: { type: Number, min: -180, max: 180 },
  deliveryInstructions: { type: String, default: '', trim: true },
  paymentMethod: { type: String, enum: ['cod'], default: 'cod' },
  paymentStatus: { type: String, enum: ['pending', 'paid', 'failed'], default: 'pending' },
  total: { type: Number, required: true, min: 0 },
  status: { type: String, enum: ['placed', 'confirmed', 'shipped', 'delivered', 'cancelled'], default: 'placed' },
  cancellationReason: { type: String, default: '', trim: true },
}, { timestamps: true })

orderSchema.index({ 'items.sellerId': 1, createdAt: -1 })

export default mongoose.model('Order', orderSchema, 'orders')
