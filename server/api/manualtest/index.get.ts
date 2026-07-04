import { connectDB } from '../../utils/mongodb'
import { ManualTest } from '../../models/ManualTest'

export default defineEventHandler(async (event) => {
  await connectDB()
  const query = getQuery(event)
  const filter: Record<string, any> = {}
  if (query.repoPath) filter.repoPath = query.repoPath
  return await (ManualTest as any).find(filter).sort({ createdAt: -1 }).lean()
})
