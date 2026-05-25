import { connectDB } from '../../utils/mongodb'
import { Route } from '../../models/Route'

export default defineEventHandler(async (event) => {
  await connectDB()
  const id = getRouterParam(event, 'id')
  await Route.findByIdAndDelete(id)
  return { success: true }
})
