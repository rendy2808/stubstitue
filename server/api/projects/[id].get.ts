import { connectDB } from '../../utils/mongodb'
import { Project } from '../../models/Project'

export default defineEventHandler(async (event) => {
  await connectDB()
  const id = getRouterParam(event, 'id')
  const project = await (Project as any).findById(id).lean()
  if (!project) throw createError({ statusCode: 404, message: 'Project not found' })
  return project
})
