import { connectDB } from '../../utils/mongodb'
import { Project } from '../../models/Project'
import { Route } from '../../models/Route'

export default defineEventHandler(async (event) => {
  await connectDB()
  const id = getRouterParam(event, 'id')

  await Route.deleteMany({ projectId: id })
  await Project.findByIdAndDelete(id)

  return { success: true }
})
