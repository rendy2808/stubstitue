import { connectDB } from '../../utils/mongodb'
import { Project } from '../../models/Project'

export default defineEventHandler(async (event) => {
  await connectDB()
  const body = await readBody(event)

  if (!body.name) throw createError({ statusCode: 400, message: 'Name is required' })

  const slug = body.slug || body.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  const existing = await (Project as any).findOne({ slug })
  if (existing) throw createError({ statusCode: 409, message: 'Slug already exists' })

  const project = await (Project as any).create({ ...body, slug })
  return project
})
