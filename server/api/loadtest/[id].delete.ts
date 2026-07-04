import { connectDB } from '../../utils/mongodb'
import { LoadTestConfig } from '../../models/LoadTestConfig'

export default defineEventHandler(async (event) => {
  await connectDB()
  const id = getRouterParam(event, 'id')
  await (LoadTestConfig as any).findByIdAndDelete(id)
  return { success: true }
})
