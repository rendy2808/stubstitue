import { connectDB } from '../../utils/mongodb'
import { ManualTest } from '../../models/ManualTest'

export default defineEventHandler(async (event) => {
  await connectDB()
  const id = getRouterParam(event, 'id')
  await (ManualTest as any).findByIdAndDelete(id)
  return { success: true }
})
