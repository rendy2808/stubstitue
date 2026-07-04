import { spawn } from 'child_process'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const { sessionId } = body

  if (!sessionId) throw createError({ statusCode: 400, message: 'sessionId required' })

  try {
    spawn('kill', ['-TERM', sessionId])
  } catch {}

  return { success: true }
})
