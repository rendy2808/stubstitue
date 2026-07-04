import { spawn, type ChildProcess } from 'child_process'
import { join } from 'path'
import { tmpdir } from 'os'
import { generateK6Script, runK6, parseK6Output } from '../../utils/loadtest'

const activeProcesses = new Map<string, ChildProcess>()
const OPENCODE_BIN = process.env.OPENCODE_BIN || 'opencode'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const {
    targetUrl, method = 'GET', headers = '', body: reqBody = '',
    rps, duration, vus, aiModel, serverSpec, phase, aiResults,
  } = body

  if (!targetUrl) throw createError({ statusCode: 400, message: 'targetUrl is required' })
  if (!aiModel) throw createError({ statusCode: 400, message: 'aiModel is required' })

  const sessionId = `ai-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

  setResponseHeaders(event, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
    'X-Accel-Buffering': 'no',
  })

  const config = event.node.res
  config.flushHeaders()
  let buffer = ''

  function send(data: any) {
    try {
      config.write(`data: ${JSON.stringify(data)}\n\n`)
      if (typeof (config as any).flush === 'function') {
        (config as any).flush()
      }
    } catch {}
  }

  event.node.req.on('close', () => {
    const proc = activeProcesses.get(sessionId)
    if (proc) {
      proc.kill('SIGTERM')
      activeProcesses.delete(sessionId)
    }
  })

  const needsRps = !rps || rps === 0
  const needsDuration = !duration || duration === ''
  const needsVus = !vus || vus === 0
  const needsParams = needsRps || needsDuration || needsVus

  if (phase === 'analyze' && aiResults) {
    const analysisPrompt = `You are a load testing analyst. Analyze these k6 load test results and provide a concise summary.

Test target: ${method} ${targetUrl}
Server spec: ${serverSpec || 'Not specified'}

Results:
${JSON.stringify(aiResults, null, 2)}

Provide:
1. Overall assessment (PASS/FAIL/WARNING)
2. Key metrics summary
3. Performance observations
4. Recommendations for improvement (if any)

Be concise and technical.`

    const proc = spawn(OPENCODE_BIN, ['run', '--model', aiModel, '--format', 'json', analysisPrompt], {
      stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...process.env, PATH: `${process.env.HOME}/.opencode/bin:${process.env.PATH}` },
    })

    activeProcesses.set(sessionId, proc)
    send({ type: 'start', phase: 'analyze', sessionId })

    let analysisBuffer = ''
    proc.stdout?.on('data', (d: Buffer) => {
      analysisBuffer += d.toString()
      const lines = analysisBuffer.split('\n')
      analysisBuffer = lines.pop() || ''
      for (const line of lines) {
        if (!line.trim()) continue
        try {
          const json = JSON.parse(line)
          if (json.type === 'text' && json.part?.text) {
            send({ type: 'output', text: json.part.text })
          }
        } catch {
          if (line.trim()) send({ type: 'output', text: line })
        }
      }
    })

    proc.stderr?.on('data', (d: Buffer) => {
      const text = d.toString()
      if (text.trim()) send({ type: 'log', text })
    })

    proc.on('close', () => {
      if (analysisBuffer.trim()) send({ type: 'output', text: analysisBuffer })
      activeProcesses.delete(sessionId)
      send({ type: 'done', phase: 'analyze' })
      config.end()
    })

    proc.on('error', (err: Error) => {
      send({ type: 'error', text: err.message })
      activeProcesses.delete(sessionId)
      config.end()
    })

    return new Promise(() => {})
  }

  let prompt = `You are a load testing expert. Help configure and analyze a load test.

Test target: ${method} ${targetUrl}`

  if (serverSpec) prompt += `\nServer specification: ${serverSpec}`
  if (headers) prompt += `\nHeaders: ${headers}`
  if (reqBody) prompt += `\nRequest body: ${reqBody}`

  if (needsParams) {
    prompt += `\n\nThe user has not specified the following parameters. Determine best-practice values based on load testing standards:`
    if (needsRps) prompt += `\n- RPS (requests per second)`
    if (needsDuration) prompt += `\n- Duration (test duration)`
    if (needsVus) prompt += `\n- VUs (virtual users)`
  }

  if (rps) prompt += `\n\nUser specified RPS: ${rps}`
  if (duration) prompt += `\nUser specified duration: ${duration}`
  if (vus) prompt += `\nUser specified VUs: ${vus}`

  prompt += `\n\nFirst, output a JSON block with the final parameters:
\`\`\`json
{
  "rps": <number>,
  "duration": "<string like 30s, 1m, 5m>",
  "vus": <number>,
  "reasoning": "<brief explanation of why these values>"
}
\`\`\`

Then explain your reasoning and what the test will cover.`

  if (serverSpec) {
    prompt += `\nConsider the server spec when determining appropriate load values.`
  }

  prompt += `\n\nIMPORTANT: This is a non-interactive automated system. Output your parameter recommendations and reasoning, then finish. The k6 load test will be executed automatically by the backend system after you complete. Do not ask for confirmation or wait for input.`

  const proc = spawn(OPENCODE_BIN, ['run', '--model', aiModel, '--format', 'json', prompt], {
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, PATH: `${process.env.HOME}/.opencode/bin:${process.env.PATH}` },
  })

  activeProcesses.set(sessionId, proc)
  send({ type: 'start', phase: 'determine', sessionId })

  let fullOutput = ''

  proc.stdout?.on('data', (d: Buffer) => {
    const text = d.toString()
    fullOutput += text
    buffer += text
    const lines = buffer.split('\n')
    buffer = lines.pop() || ''
    for (const line of lines) {
      if (!line.trim()) continue
      try {
        const json = JSON.parse(line)
        if (json.type === 'text' && json.part?.text) {
          send({ type: 'output', text: json.part.text })
        }
      } catch {
        if (line.trim()) send({ type: 'output', text: line })
      }
    }
  })

  proc.stderr?.on('data', (d: Buffer) => {
    const text = d.toString()
    if (text.trim()) send({ type: 'log', text })
  })

  proc.on('close', async () => {
    try {
      if (buffer.trim()) send({ type: 'output', text: buffer })

      const jsonMatch = fullOutput.match(/```json\s*\n([\s\S]*?)\n```/)
      let finalParams = { rps: Number(rps) || 50, duration: duration || '30s', vus: Number(vus) || 10 }

      if (jsonMatch && jsonMatch[1]) {
        try {
          const parsed = JSON.parse(jsonMatch[1])
          if (needsRps && parsed.rps) finalParams.rps = parsed.rps
          if (needsDuration && parsed.duration) finalParams.duration = parsed.duration
          if (needsVus && parsed.vus) finalParams.vus = parsed.vus
        } catch {}
      }

      send({ type: 'params', ...finalParams })
      send({ type: 'k6_start', message: `Running k6 with RPS=${finalParams.rps}, Duration=${finalParams.duration}, VUs=${finalParams.vus}...` })

      const script = generateK6Script({
        targetUrl, method, headers, body: reqBody,
        rps: finalParams.rps,
        duration: finalParams.duration,
        vus: finalParams.vus,
      })

      const summaryPath = join(tmpdir(), `k6-ai-${Date.now()}.json`)
      const startTime = Date.now()

      send({ type: 'log', text: 'Starting k6 process...' })

      const heartbeatInterval = setInterval(() => {
        const elapsed = Math.floor((Date.now() - startTime) / 1000)
        send({ type: 'log', text: `k6 running... ${elapsed}s elapsed` })
      }, 5000)

      const k6Result = await runK6(script, summaryPath, 300000)

      clearInterval(heartbeatInterval)

      const totalTime = Math.floor((Date.now() - startTime) / 1000)
      send({ type: 'log', text: `k6 completed in ${totalTime}s` })

      if (k6Result.code !== 0) {
        send({ type: 'error', text: `k6 failed (code ${k6Result.code}): ${k6Result.stderr || k6Result.stdout}` })
        send({ type: 'done', phase: 'error' })
        config.end()
        return
      }

      const k6Parsed = parseK6Output(k6Result.stdout)
      send({ type: 'k6_done', results: k6Parsed })

      send({ type: 'log', text: 'Initializing AI analysis...' })
      const analysisPrompt = `Analyze these k6 load test results:

Test: ${method} ${targetUrl}
Server: ${serverSpec || 'Not specified'}
Parameters: RPS=${finalParams.rps}, Duration=${finalParams.duration}, VUs=${finalParams.vus}

Results:
${JSON.stringify(k6Parsed, null, 2)}

Provide a concise summary: overall status (PASS/FAIL/WARNING), key metrics, observations, and recommendations.`

      const analysisProc = spawn(OPENCODE_BIN, ['run', '--model', aiModel, '--format', 'json', analysisPrompt], {
        stdio: ['ignore', 'pipe', 'pipe'],
        env: { ...process.env, PATH: `${process.env.HOME}/.opencode/bin:${process.env.PATH}` },
      })

      activeProcesses.set(sessionId, analysisProc)
      send({ type: 'analysis_start' })

      let analysisBuffer = ''
      let fullAnalysis = ''
      analysisProc.stdout?.on('data', (d: Buffer) => {
        const text = d.toString()
        analysisBuffer += text
        fullAnalysis += text
        const lines = analysisBuffer.split('\n')
        analysisBuffer = lines.pop() || ''
        for (const line of lines) {
          if (!line.trim()) continue
          try {
            const json = JSON.parse(line)
            if (json.type === 'text' && json.part?.text) {
              send({ type: 'output', text: json.part.text })
            }
          } catch {
            if (line.trim()) send({ type: 'output', text: line })
          }
        }
      })

      analysisProc.stderr?.on('data', (d: Buffer) => {
        const text = d.toString()
        if (text.trim()) send({ type: 'log', text })
      })

      analysisProc.on('close', () => {
        if (analysisBuffer.trim()) send({ type: 'output', text: analysisBuffer })
        activeProcesses.delete(sessionId)
        send({ type: 'done', phase: 'complete', results: k6Parsed, analysis: fullAnalysis })
        setTimeout(() => config.end(), 200)
      })

      analysisProc.on('error', (err: Error) => {
        send({ type: 'error', text: `Analysis failed: ${err.message}` })
        activeProcesses.delete(sessionId)
        send({ type: 'done', phase: 'complete', results: k6Parsed, analysis: fullAnalysis })
        setTimeout(() => config.end(), 200)
      })
    } catch (err: any) {
      send({ type: 'error', text: `Unexpected error: ${err.message}` })
      send({ type: 'done', phase: 'error' })
      config.end()
    }
  })

  proc.on('error', (err: Error) => {
    send({ type: 'error', text: `Failed to start opencode: ${err.message}. Make sure opencode is installed.` })
    activeProcesses.delete(sessionId)
    config.end()
  })

  return new Promise(() => {})
})
