import 'dotenv/config'
import mongoose from 'mongoose'
import app from './app.js'

const port = process.env.PORT || 5050

if (!process.env.MONGODB_URI) {
  throw new Error('MONGODB_URI is missing from backend/.env')
}

try {
  await mongoose.connect(process.env.MONGODB_URI)
  console.log('MongoDB connected')
  app.listen(port, () => {
    console.log(`Backend running at http://localhost:${port}`)
  })
} catch (error) {
  console.error('MongoDB connection failed:', error.message)
  process.exit(1)
}
