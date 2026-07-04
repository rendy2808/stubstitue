import { spawn, type ChildProcess } from 'child_process'
import { connectDB } from '../../utils/mongodb'
import { ManualTest } from '../../models/ManualTest'
import {
  validateRepoPath, getDiff, getCommitLog, getRepoConfig,
  buildTestPrompt, buildExecutionPrompt, buildMarkdownScript,
} from '../../utils/manualtest'

const activeProcesses = new Map<string, ChildProcess>()
const OPENCODE_BIN = process.env.OPENCODE_BIN || 'opencode'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const { repoPath, branch, baseBranch = 'main', aiModel } = body

  if (!repoPath) throw createError({ statusCode: 400, message: 'repoPath is required' })
  if (!branch) throw createError({ statusCode: 400, message: 'branch is required' })
  if (!aiModel) throw createError({ statusCode: 400, message: 'aiModel is required' })
  if (!validateRepoPath(repoPath)) throw createError({ statusCode: 400, message: 'Invalid git repository path' })

  const sessionId = `mt-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

  setResponseHeaders(event, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
    'X-Accel-Buffering': 'no',
  })

  const res = event.node.res
  res.flushHeaders()

  function send(data: any) {
    try {
      res.write(`data: ${JSON.stringify(data)}\n\n`)
      if (typeof (res as any).flush === 'function') (res as any).flush()
    } catch {}
  }

  event.node.req.on('close', () => {
    const proc = activeProcesses.get(sessionId)
    if (proc) { proc.kill('SIGTERM'); activeProcesses.delete(sessionId) }
  })

  send({ type: 'start', phase: 'init', sessionId })
  send({ type: 'log', text: `Repository: ${repoPath}` })
  send({ type: 'log', text: `Branch: ${branch} (base: ${baseBranch})` })
  send({ type: 'log', text: `Model: ${aiModel}` })
  send({ type: 'log', text: '---' })

  let testRecord: any
  try {
    send({ type: 'phase', phase: 'connecting', text: 'Connecting to database...' })
    await connectDB()
    testRecord = await (ManualTest as any).create({
      repoPath, branch, baseBranch, aiModel, status: 'planning',
    })
    send({ type: 'log', text: `Test ID: ${testRecord._id}` })
  } catch (err: any) {
    send({ type: 'error', text: `Database error: ${err.message}` })
    send({ type: 'done', phase: 'error' })
    res.end()
    return
  }

  let diff = ''
  let commitLog = ''
  let repoConfig: Record<string, any> = {}

  try {
    send({ type: 'phase', phase: 'analyzing', text: 'Analyzing repository changes...' })
    diff = getDiff(repoPath, baseBranch, branch)
    commitLog = getCommitLog(repoPath, baseBranch, branch)
    repoConfig = getRepoConfig(repoPath)

    if (!diff && !commitLog) {
      send({ type: 'log', text: 'No diff found between branches, checking uncommitted changes...' })
      try {
        const { execSync } = require('child_process')
        diff = execSync('git diff HEAD', { cwd: repoPath, encoding: 'utf-8', timeout: 30000, maxBuffer: 10 * 1024 * 1024 })
      } catch {}
    }

    send({ type: 'log', text: `Diff size: ${diff.length} chars` })
    send({ type: 'log', text: `Config files found: ${Object.keys(repoConfig).join(', ') || 'none'}` })
    send({ type: 'log', text: '---' })
  } catch (err: any) {
    send({ type: 'error', text: `Failed to analyze repo: ${err.message}` })
    await (ManualTest as any).findByIdAndUpdate(testRecord._id, { status: 'failed' })
    send({ type: 'done', phase: 'error' })
    res.end()
    return
  }

  await (ManualTest as any).findByIdAndUpdate(testRecord._id, { diff: diff.substring(0, 100000) })

  send({ type: 'phase', phase: 'planning', text: 'AI is planning test cases...' })
  send({ type: 'log', text: 'Sending changes to AI for test planning...' })

  const planPrompt = buildTestPrompt(diff, commitLog, repoConfig, branch, baseBranch)

  const planResult = await runOpenCode(sessionId, aiModel, planPrompt, repoPath, send)
  if (!planResult) {
    await (ManualTest as any).findByIdAndUpdate(testRecord._id, { status: 'failed' })
    send({ type: 'done', phase: 'error' })
    res.end()
    return
  }

  let testPlan: any = null
  try {
    const jsonMatch = planResult.match(/```json\s*\n([\s\S]*?)\n```/)
    if (jsonMatch?.[1]) {
      testPlan = JSON.parse(jsonMatch[1])
    }
  } catch {}

  if (!testPlan) {
    try {
      const startIdx = planResult.indexOf('{')
      const endIdx = planResult.lastIndexOf('}')
      if (startIdx !== -1 && endIdx !== -1) {
        testPlan = JSON.parse(planResult.substring(startIdx, endIdx + 1))
      }
    } catch {}
  }

  if (!testPlan) {
    testPlan = { summary: planResult, testCases: [], securityConcerns: [], queryAnalysis: '', regressionRisks: [], dataRequirements: [] }
  }

  send({ type: 'plan', data: testPlan })
  await (ManualTest as any).findByIdAndUpdate(testRecord._id, { testPlan, status: 'running' })

  send({ type: 'phase', phase: 'executing', text: 'AI is executing test cases...' })
  send({ type: 'log', text: '---' })
  send({ type: 'log', text: `Test cases planned: ${testPlan.testCases?.length || 0}` })
  send({ type: 'log', text: 'Starting test execution...' })

  const execPrompt = buildExecutionPrompt(JSON.stringify(testPlan, null, 2), diff, repoConfig, repoPath)

  const execResult = await runOpenCode(sessionId, aiModel, execPrompt, repoPath, send)

  let testResults: any = null
  if (execResult) {
    try {
      const jsonMatch = execResult.match(/```json\s*\n([\s\S]*?)\n```/)
      if (jsonMatch?.[1]) {
        testResults = JSON.parse(jsonMatch[1])
      }
    } catch {}

    if (!testResults) {
      try {
        const startIdx = execResult.indexOf('{')
        const endIdx = execResult.lastIndexOf('}')
        if (startIdx !== -1 && endIdx !== -1) {
          testResults = JSON.parse(execResult.substring(startIdx, endIdx + 1))
        }
      } catch {}
    }
  }

  if (!testResults) {
    testResults = { overallStatus: 'WARNING', totalTests: 0, passed: 0, failed: 0, skipped: 0, results: [], issuesFound: [], securityFindings: [], queryAnalysis: execResult || 'Could not parse results', recommendations: [] }
  }

  send({ type: 'results', data: testResults })

  send({ type: 'phase', phase: 'reporting', text: 'Generating markdown report...' })
  const markdownScript = buildMarkdownScript(testPlan, testResults, branch, baseBranch, repoPath)
  send({ type: 'markdown', text: markdownScript })

  const securityAnalysis = testResults.securityFindings?.join('\n') || testPlan.securityConcerns?.join('\n') || ''
  const queryAnalysis = testResults.queryAnalysis || testPlan.queryAnalysis || ''
  const analysis = `Status: ${testResults.overallStatus}\nPassed: ${testResults.passed}/${testResults.totalTests}\nFailed: ${testResults.failed}\nIssues: ${testResults.issuesFound?.length || 0}`

  await (ManualTest as any).findByIdAndUpdate(testRecord._id, {
    status: 'completed',
    testResults,
    analysis,
    securityAnalysis,
    queryAnalysis,
    markdownScript,
  })

  send({ type: 'done', phase: 'complete', testId: testRecord._id })
  setTimeout(() => res.end(), 200)

  return new Promise(() => {})
})

function runOpenCode(
  sessionId: string,
  aiModel: string,
  prompt: string,
  repoPath: string,
  send: (data: any) => void,
): Promise<string> {
  return new Promise((resolve) => {
    const proc = spawn(OPENCODE_BIN, ['run', '--model', aiModel, '--format', 'json', '--dir', repoPath, prompt], {
      stdio: ['ignore', 'pipe', 'pipe'],
      cwd: repoPath,
      env: { ...process.env, PATH: `${process.env.HOME}/.opencode/bin:${process.env.PATH}` },
    })

    activeProcesses.set(sessionId, proc)
    let fullOutput = ''

    proc.stdout?.on('data', (d: Buffer) => {
      const text = d.toString()
      fullOutput += text
      const lines = text.split('\n')
      for (const line of lines) {
        if (!line.trim()) continue
        try {
          const json = JSON.parse(line)
          if (json.type === 'text' && json.part?.text) {
            send({ type: 'output', text: json.part.text })
          }
        } catch {
          // skip non-JSON lines
        }
      }
    })

    proc.stderr?.on('data', (d: Buffer) => {
      const text = d.toString()
      if (text.trim()) send({ type: 'log', text })
    })

    proc.on('close', () => {
      activeProcesses.delete(sessionId)
      resolve(fullOutput)
    })

    proc.on('error', (err: Error) => {
      send({ type: 'error', text: `opencode error: ${err.message}` })
      activeProcesses.delete(sessionId)
      resolve('')
    })
  })
}
