import { mkdirSync } from 'node:fs'
import { extname, join } from 'node:path'
import { randomBytes } from 'node:crypto'
import multer from 'multer'

const uploadDirectory = join(process.cwd(), 'uploads', 'seller-documents')
mkdirSync(uploadDirectory, { recursive: true })

const storage = multer.diskStorage({
  destination: (_request, _file, callback) => callback(null, uploadDirectory),
  filename: (_request, file, callback) => {
    const extension = extname(file.originalname).toLowerCase()
    callback(null, `${Date.now()}-${randomBytes(12).toString('hex')}${extension}`)
  },
})

const allowedTypes = new Set(['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 3 },
  fileFilter: (_request, file, callback) => {
    callback(allowedTypes.has(file.mimetype) ? null : new Error('Documents must be JPG, PNG, WEBP, or PDF'), allowedTypes.has(file.mimetype))
  },
})

export const sellerDocumentUploads = upload.fields([
  { name: 'bankDocument', maxCount: 1 },
  { name: 'companyPanCard', maxCount: 1 },
  { name: 'kycDocument', maxCount: 1 },
])
