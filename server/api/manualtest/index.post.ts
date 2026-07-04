import { connectDB } from '../../utils/mongodb'
import { ManualTest } from '../../models/ManualTest'

export default defineEventHandler(async (event) => {
  await connectDB()
  const body = await readBody(event)
  if (!body.repoPath || !body.branch) {
    throw createError({ statusCode: 400, message: 'repoPath and branch are required' })
  }
  const test = await (ManualTest as any).create(body)
  return test.toObject ? test.toObject() : test
})
