import { connectDB } from '../../utils/mongodb'
import { Project } from '../../models/Project'
import { Route } from '../../models/Route'

export default defineEventHandler(async (event) => {
  await connectDB()
  const id = getRouterParam(event, 'id')

  await (Route as any).deleteMany({ projectId: id })
  await (Project as any).findByIdAndDelete(id)

  return { success: true }
})
