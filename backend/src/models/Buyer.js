import mongoose from 'mongoose'
import accountSchema from './accountSchema.js'

const buyerSchema = accountSchema.clone()
buyerSchema.add({
  deliveryAddress: { type: String, required: true, trim: true },
})

export default mongoose.model('Buyer', buyerSchema, 'buyers')
