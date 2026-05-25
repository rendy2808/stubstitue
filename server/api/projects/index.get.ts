import { connectDB } from '../../utils/mongodb'
import { Project } from '../../models/Project'
import { Route } from '../../models/Route'

export default defineEventHandler(async () => {
  await connectDB()
  const projects = await Project.find().sort({ createdAt: -1 }).lean()

  const counts = await Route.aggregate([
    { $group: { _id: '$projectId', count: { $sum: 1 } } },
  ])
  const countMap = Object.fromEntries(counts.map((c: any) => [c._id.toString(), c.count]))

  return projects.map((p: any) => ({
    ...p,
    routeCount: countMap[p._id.toString()] || 0,
  }))
})
