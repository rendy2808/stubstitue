import { connectDB } from '../../utils/mongodb'
import { Route } from '../../models/Route'

export default defineEventHandler(async (event) => {
  await connectDB()
  const id = getRouterParam(event, 'id')
  const body = await readBody(event)

  const route = await (Route as any).findByIdAndUpdate(
    id,
    { ...body, updatedAt: new Date() },
    { new: true }
  )
  if (!route) throw createError({ statusCode: 404, message: 'Route not found' })
  return route
})
