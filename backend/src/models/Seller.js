import mongoose from 'mongoose'
import accountSchema from './accountSchema.js'

const sellerSchema = accountSchema.clone()
sellerSchema.add({
  pincode: { type: String, required: true, match: /^[1-9][0-9]{5}$/ },
  pickupLocation: { type: String, required: true, trim: true },
  latitude: { type: Number, min: -90, max: 90 },
  longitude: { type: Number, min: -180, max: 180 },
  pickupAddresses: [{
    label: { type: String, default: 'Primary', trim: true },
    addressLine: { type: String, required: true, trim: true },
    city: { type: String, default: '', trim: true },
    state: { type: String, default: '', trim: true },
    pincode: { type: String, required: true, match: /^[1-9][0-9]{5}$/ },
    latitude: { type: Number, min: -90, max: 90 },
    longitude: { type: Number, min: -180, max: 180 },
    isDefault: { type: Boolean, default: false },
  }],
  bankName: { type: String, required: true, trim: true, select: false },
  accountNumber: { type: String, required: true, trim: true, select: false },
  ifscCode: { type: String, required: true, uppercase: true, trim: true, select: false },
  bankDocumentPath: { type: String, required: true, select: false },
  companyName: { type: String, required: true, trim: true },
  companyPan: { type: String, required: true, uppercase: true, trim: true, select: false },
  companyGstNumber: { type: String, required: true, uppercase: true, trim: true, select: false },
  companyPanCardPath: { type: String, required: true, select: false },
  kycDocumentPath: { type: String, required: true, select: false },
})

export default mongoose.model('Seller', sellerSchema, 'sellers')
