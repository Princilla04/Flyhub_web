import cors from 'cors'
import express from 'express'
import mongoose from 'mongoose'
import { createHash, randomBytes, randomInt } from 'node:crypto'
import { unlink } from 'node:fs/promises'
import Buyer from './models/Buyer.js'
import EmailVerification from './models/EmailVerification.js'
import Seller from './models/Seller.js'
import { sellerDocumentUploads } from './middleware/sellerUploads.js'
import { isEmailConfigured, sendVerificationEmail } from './services/emailService.js'

const app = express()

app.use(cors())
app.use(express.json())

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
    await sendVerificationEmail({ email: normalizedEmail, name: 'Flyhub user', code })

    return response.json({ success: true, message: `Verification code sent to ${normalizedEmail}` })
  } catch (error) {
    return next(error)
  }
})

const registerAccount = (role) => async (request, response, next) => {
  const { name, email, deliveryAddress, pickupLocation, pincode, bankName, accountNumber, ifscCode, companyName, companyPan, companyGstNumber, legalAccepted } = request.body
  const normalizedEmail = email?.trim().toLowerCase()
  const location = role === 'buyer' ? deliveryAddress : pickupLocation
  const uploadedFiles = Object.values(request.files || {}).flat()
  const removeUploads = () => Promise.all(uploadedFiles.map((file) => unlink(file.path).catch(() => {})))
  const fail = async (status, message) => {
    await removeUploads()
    return response.status(status).json({ success: false, message })
  }

  if (!name?.trim() || !normalizedEmail || !location?.trim() || !pincode?.trim()) {
    return fail(400, 'All fields are required')
  }

  const acceptedLegalPolicies = legalAccepted === true || legalAccepted === 'true'
  if (!acceptedLegalPolicies) {
    return fail(400, 'You must accept the Terms and Conditions and Privacy Policy')
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return fail(400, 'Enter a valid email address')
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
    return fail(403, 'Verify your email before registering')
  }

  try {
    const AccountModel = role === 'buyer' ? Buyer : Seller
    const account = await AccountModel.create({
      name: name.trim(),
      email: normalizedEmail,
      ...(role === 'buyer'
        ? { deliveryAddress: deliveryAddress.trim() }
        : {
            pickupLocation: pickupLocation.trim(),
            bankName: bankName.trim(),
            accountNumber: accountNumber.trim(),
            ifscCode: ifscCode.trim().toUpperCase(),
            bankDocumentPath: request.files.bankDocument[0].path,
            companyName: companyName.trim(),
            companyPan: companyPan.trim().toUpperCase(),
            companyGstNumber: companyGstNumber.trim().toUpperCase(),
            companyPanCardPath: request.files.companyPanCard[0].path,
            kycDocumentPath: request.files.kycDocument[0].path,
          }),
      pincode: pincode.trim(),
      emailVerified: true,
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
        ...(role === 'buyer'
          ? { deliveryAddress: account.deliveryAddress }
          : { pickupLocation: account.pickupLocation }),
        pincode: account.pincode,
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
