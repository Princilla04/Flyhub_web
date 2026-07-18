import { mkdirSync } from 'node:fs'
import { extname, join } from 'node:path'
import { randomBytes } from 'node:crypto'
import multer from 'multer'

const productUploadDirectory = join(process.cwd(), 'uploads', 'products')
mkdirSync(productUploadDirectory, { recursive: true })

const storage = multer.diskStorage({
  destination: (_request, _file, callback) => callback(null, productUploadDirectory),
  filename: (_request, file, callback) => callback(null, `${Date.now()}-${randomBytes(12).toString('hex')}${extname(file.originalname).toLowerCase()}`),
})

const allowedImageTypes = new Set(['image/jpeg', 'image/png', 'image/webp'])

export const productImageUploads = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 3 },
  fileFilter: (_request, file, callback) => {
    const accepted = allowedImageTypes.has(file.mimetype)
    callback(accepted ? null : new Error('Product images must be JPG, PNG, or WEBP'), accepted)
  },
}).array('images', 3)
