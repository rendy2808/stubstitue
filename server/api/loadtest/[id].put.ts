import { connectDB } from '../../utils/mongodb'
import { LoadTestConfig } from '../../models/LoadTestConfig'

export default defineEventHandler(async (event) => {
  await connectDB()
  const id = getRouterParam(event, 'id')
  const body = await readBody(event)
  const config = await (LoadTestConfig as any).findByIdAndUpdate(id, body, { new: true }).lean()
  if (!config) throw createError({ statusCode: 404, message: 'Config not found' })
  return config
})
