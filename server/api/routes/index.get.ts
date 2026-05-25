import { connectDB } from '../../utils/mongodb'
import { Route } from '../../models/Route'

export default defineEventHandler(async (event) => {
  await connectDB()
  const query = getQuery(event)
  const filter: any = {}
  if (query.projectId) filter.projectId = query.projectId

  const routes = await Route.find(filter).sort({ createdAt: -1 }).lean()
  return routes
})
