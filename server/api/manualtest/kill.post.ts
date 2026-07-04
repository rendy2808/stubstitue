import { spawn } from 'child_process'

const activeProcesses = new Map<string, any>()

export function getActiveProcesses() {
  return activeProcesses
}

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const { sessionId } = body

  if (!sessionId) throw createError({ statusCode: 400, message: 'sessionId required' })

  const proc = activeProcesses.get(sessionId)
  if (proc) {
    proc.kill('SIGTERM')
    activeProcesses.delete(sessionId)
  }

  return { success: true }
})
