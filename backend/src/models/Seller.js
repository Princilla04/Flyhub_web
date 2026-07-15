import mongoose from 'mongoose'
import accountSchema from './accountSchema.js'

const sellerSchema = accountSchema.clone()
sellerSchema.add({
  pickupLocation: { type: String, required: true, trim: true },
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
