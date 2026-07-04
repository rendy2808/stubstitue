import { generateK6Script, runK6, parseK6Output } from '../../utils/loadtest'
import { join } from 'path'
import { tmpdir } from 'os'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)

  const {
    targetUrl, method = 'GET', headers = '', body: reqBody = '',
    rps = 50, duration = '30s', vus = 10, configId,
  } = body

  if (!targetUrl) throw createError({ statusCode: 400, message: 'targetUrl is required' })

  const script = generateK6Script({
    targetUrl, method, headers, body: reqBody,
    rps: Number(rps) || 50,
    duration: duration || '30s',
    vus: Number(vus) || 10,
  })

  const summaryPath = join(tmpdir(), `k6-summary-${Date.now()}.json`)
  const result = await runK6(script, summaryPath, 300000)

  if (result.code !== 0) {
    throw createError({ statusCode: 500, message: result.stderr || result.stdout || 'Failed to run k6' })
  }

  const parsed = parseK6Output(result.stdout)
  parsed.script = script
  parsed.config = { targetUrl, method, headers, body: reqBody, rps, duration, vus }
  parsed.timestamp = new Date().toISOString()

  if (configId) {
    try {
      const { connectDB } = await import('../../utils/mongodb')
      const { LoadTestConfig } = await import('../../models/LoadTestConfig')
      await connectDB()
      await (LoadTestConfig as any).findByIdAndUpdate(configId, { lastResult: parsed })
    } catch {}
  }

  return parsed
})
