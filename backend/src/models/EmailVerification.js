import mongoose from 'mongoose'

const emailVerificationSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    codeHash: { type: String, required: true, select: false },
    expiresAt: { type: Date, required: true, index: { expires: 0 }, select: false },
    attempts: { type: Number, default: 0, select: false },
    verified: { type: Boolean, default: false },
  },
  { timestamps: true },
)

export default mongoose.model('EmailVerification', emailVerificationSchema, 'emailverifications')
