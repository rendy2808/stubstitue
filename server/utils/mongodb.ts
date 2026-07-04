import mongoose from 'mongoose'

let isConnected = false

export async function connectDB() {
  if (isConnected) return

  const config = useRuntimeConfig()
  const uri = config.mongodbUri

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
      connectTimeoutMS: 5000,
    })
    isConnected = true
    console.log('[stubstitute] MongoDB connected')
  } catch (err) {
    console.error('[stubstitute] MongoDB connection failed:', err)
    throw err
  }
}
