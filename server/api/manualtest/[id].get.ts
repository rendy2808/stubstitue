import { connectDB } from '../../utils/mongodb'
import { ManualTest } from '../../models/ManualTest'

export default defineEventHandler(async (event) => {
  await connectDB()
  const id = getRouterParam(event, 'id')
  const test = await (ManualTest as any).findById(id).lean()
  if (!test) throw createError({ statusCode: 404, message: 'Test not found' })
  return test
})
