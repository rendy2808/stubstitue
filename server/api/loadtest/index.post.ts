import { connectDB } from '../../utils/mongodb'
import { LoadTestConfig } from '../../models/LoadTestConfig'

export default defineEventHandler(async (event) => {
  await connectDB()
  const body = await readBody(event)
  if (!body.name || !body.targetUrl) {
    throw createError({ statusCode: 400, message: 'name and targetUrl are required' })
  }
  const config = await (LoadTestConfig as any).create(body)
  return config.toObject ? config.toObject() : config
})
