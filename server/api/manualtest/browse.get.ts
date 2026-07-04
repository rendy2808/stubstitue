import { readdirSync, statSync } from 'fs'
import { join, resolve } from 'path'
import { homedir } from 'os'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const dir = (query.dir as string) || homedir()
  const resolved = resolve(dir)

  try {
    const entries = readdirSync(resolved, { withFileTypes: true })
    const dirs = entries
      .filter((e) => {
        if (e.name.startsWith('.')) return false
        if (!e.isDirectory()) return false
        try { statSync(join(resolved, e.name)) } catch { return false }
        return true
      })
      .map((e) => ({ name: e.name, path: join(resolved, e.name) }))
      .sort((a, b) => a.name.localeCompare(b.name))

    const isGitRepo = (() => {
      try { statSync(join(resolved, '.git')); return true } catch { return false }
    })()

    return { currentPath: resolved, dirs, isGitRepo }
  } catch (err: any) {
    throw createError({ statusCode: 400, message: `Cannot read directory: ${err.message}` })
  }
})
