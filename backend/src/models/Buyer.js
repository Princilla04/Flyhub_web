import mongoose from 'mongoose'
import accountSchema from './accountSchema.js'

const buyerSchema = accountSchema.clone()
buyerSchema.add({
  deliveryLocation: { type: String, required: true, trim: true },
  pincode: { type: String, required: true, match: /^[1-9][0-9]{5}$/ },
  latitude: { type: Number, min: -90, max: 90 },
  longitude: { type: Number, min: -180, max: 180 },
  addresses: [{
    label: { type: String, default: 'Home', trim: true },
    recipientName: { type: String, required: true, trim: true },
    phone: { type: String, required: true, match: /^[6-9][0-9]{9}$/ },
    addressLine: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    pincode: { type: String, required: true, match: /^[1-9][0-9]{5}$/ },
    latitude: { type: Number, min: -90, max: 90 },
    longitude: { type: Number, min: -180, max: 180 },
    isDefault: { type: Boolean, default: false },
  }],
})

export default mongoose.model('Buyer', buyerSchema, 'buyers')
