import { getBranches, validateRepoPath } from '../../utils/manualtest'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const repoPath = query.repoPath as string

  if (!repoPath) throw createError({ statusCode: 400, message: 'repoPath is required' })
  if (!validateRepoPath(repoPath)) throw createError({ statusCode: 400, message: 'Invalid git repository path' })

  try {
    const branches = getBranches(repoPath)
    return { branches }
  } catch (err: any) {
    throw createError({ statusCode: 500, message: `Failed to fetch branches: ${err.message}` })
  }
})
