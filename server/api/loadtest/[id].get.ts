import { connectDB } from '../../utils/mongodb'
import { LoadTestConfig } from '../../models/LoadTestConfig'

export default defineEventHandler(async (event) => {
  await connectDB()
  const id = getRouterParam(event, 'id')
  const config = await (LoadTestConfig as any).findById(id).lean()
  if (!config) throw createError({ statusCode: 404, message: 'Config not found' })
  return config
})
