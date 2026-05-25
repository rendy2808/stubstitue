import { connectDB } from '../../utils/mongodb'
import { Route } from '../../models/Route'

export default defineEventHandler(async (event) => {
  await connectDB()
  const body = await readBody(event)

  if (!body.projectId) throw createError({ statusCode: 400, message: 'projectId is required' })
  if (!body.path) throw createError({ statusCode: 400, message: 'path is required' })

  const route = await Route.create({
    ...body,
    responses: body.responses?.length ? body.responses : [{
      statusCode: 200,
      body: '{\n  "message": "Hello from Stubstitute!"\n}',
      contentType: 'application/json',
      delay: 0,
      label: 'Default',
      isActive: true,
    }],
  })

  return route
})
