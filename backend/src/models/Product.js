import mongoose from 'mongoose'

const productSchema = new mongoose.Schema(
  {
    sellerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Seller', required: true, index: true },
    sellerName: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    additionalInformation: { type: String, default: '', trim: true },
    price: { type: Number, required: true, min: 0 },
    weight: { type: Number, min: 0.001 },
    weightUnit: { type: String, enum: ['kg', 'g', 'mg', 'lb', 'oz'] },
    imageUrls: { type: [String], required: true, validate: [(images) => images.length >= 1 && images.length <= 3, 'Upload 1 to 3 product images'] },
  },
  { timestamps: true },
)

export default mongoose.model('Product', productSchema, 'products')
