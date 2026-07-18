import mongoose from 'mongoose'

const accountSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    passwordSalt: { type: String, required: true, select: false },
    pincode: { type: String, match: /^[1-9][0-9]{5}$/ },
    emailVerified: { type: Boolean, required: true, default: true },
    termsAcceptedAt: { type: Date, required: true },
    privacyAcceptedAt: { type: Date, required: true },
  },
  { timestamps: true },
)

export default accountSchema
