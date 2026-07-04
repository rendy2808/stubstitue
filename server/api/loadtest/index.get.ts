import { connectDB } from '../../utils/mongodb'
import { LoadTestConfig } from '../../models/LoadTestConfig'

export default defineEventHandler(async (event) => {
  await connectDB()
  const query = getQuery(event)
  const projectId = query.projectId as string
  const filter = projectId ? { projectId } : {}
  return await (LoadTestConfig as any).find(filter).sort({ updatedAt: -1 }).lean()
})
