import { connectDB } from '../../utils/mongodb'
import { Project } from '../../models/Project'

export default defineEventHandler(async (event) => {
  await connectDB()
  const id = getRouterParam(event, 'id')
  const body = await readBody(event)

  const project = await (Project as any).findByIdAndUpdate(
    id,
    { ...body, updatedAt: new Date() },
    { new: true }
  )
  if (!project) throw createError({ statusCode: 404, message: 'Project not found' })
  return project
})
