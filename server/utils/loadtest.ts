import { spawn, type ChildProcess } from 'child_process'
import { writeFileSync, unlinkSync, existsSync } from 'fs'
import { join } from 'path'
import { tmpdir } from 'os'

export function generateK6Script(config: {
  targetUrl: string
  method: string
  headers?: string
  body?: string
  rps: number
  duration: string
  vus: number
}) {
  let headersObj = '{}'
  if (config.headers) {
    try {
      const parsed = JSON.parse(config.headers)
      headersObj = JSON.stringify(parsed)
    } catch {
      headersObj = '{}'
    }
  }

  let bodyStr = ''
  if (config.body && ['POST', 'PUT', 'PATCH'].includes(config.method)) {
    bodyStr = `const BODY = \`${config.body.replace(/`/g, '\\`')}\`;`
  }

  return `import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  scenarios: {
    load_test: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '5s', target: ${config.vus} },
        { duration: '${config.duration}', target: ${config.vus} },
        { duration: '5s', target: 0 },
      ],
      exec: 'default',
    },
  },
  thresholds: {
    http_req_duration: ['p(95)<30000'],
    http_req_failed: ['rate<1'],
  },
  ext: {
    loadimpact: {
      maxRPS: ${config.rps},
    },
  },
};

${bodyStr}

export default function () {
  const url = '${config.targetUrl}';
  const params = {
    headers: ${headersObj},
  };

  let res;
  const method = '${config.method}';

  switch (method) {
    case 'GET':
      res = http.get(url, params);
      break;
    case 'POST':
      res = http.post(url, typeof BODY !== 'undefined' ? BODY : null, params);
      break;
    case 'PUT':
      res = http.put(url, typeof BODY !== 'undefined' ? BODY : null, params);
      break;
    case 'PATCH':
      res = http.patch(url, typeof BODY !== 'undefined' ? BODY : null, params);
      break;
    case 'DELETE':
      res = http.del(url, typeof BODY !== 'undefined' ? BODY : null, params);
      break;
    default:
      res = http.get(url, params);
  }

  check(res, {
    'status is valid': (r) => r.status >= 100 && r.status < 600,
  });
}
`
}

export async function detectK6Runtime(): Promise<'local' | 'docker' | null> {
  return new Promise((resolve) => {
    const localK6Path = `${process.env.HOME}/.local/bin/k6`
    const proc = spawn('which', ['k6'])
    proc.on('close', (code: number | null) => {
      if (code === 0) return resolve('local')
      if (existsSync(localK6Path)) return resolve('local')
      const dockerCheck = spawn('docker', ['info'])
      dockerCheck.on('close', (dCode: number | null) => {
        if (dCode === 0) return resolve('docker')
        resolve(null)
      })
      dockerCheck.on('error', () => resolve(null))
    })
    proc.on('error', () => resolve(null))
  })
}

export function runK6(script: string, summaryPath: string, timeoutMs: number = 300000): Promise<{ code: number; stdout: string; stderr: string }> {
  const scriptPath = join(tmpdir(), `k6-script-${Date.now()}.js`)
  writeFileSync(scriptPath, script)
  console.log('[k6] Script written to:', scriptPath)

  return new Promise(async (resolve) => {
    const runtime = await detectK6Runtime()
    console.log('[k6] Detected runtime:', runtime)
    if (!runtime) {
      return resolve({ code: -1, stdout: '', stderr: 'k6 not found. Install k6 or Docker to run load tests.' })
    }

    let proc: ChildProcess
    const localK6Path = `${process.env.HOME}/.local/bin/k6`
    let resolved = false
    let stdout = ''
    let stderr = ''

    const timeout = setTimeout(() => {
      console.log('[k6] Timeout reached, killing process')
      if (proc) proc.kill('SIGKILL')
      if (!resolved) {
        resolved = true
        resolve({ code: -1, stdout, stderr: `k6 timed out after ${timeoutMs}ms` })
      }
    }, timeoutMs)

    if (runtime === 'local') {
      const k6Cmd = existsSync(localK6Path) ? localK6Path : 'k6'
      console.log('[k6] Spawning local k6:', k6Cmd)
      proc = spawn(k6Cmd, ['run', '--out', `json=${summaryPath}.raw`, scriptPath])
    } else {
      proc = spawn('docker', [
        'run', '--rm', '-i',
        '-v', `${scriptPath}:/script.js:ro`,
        'grafana/k6:latest',
        'run', '--out', `json=/tmp/k6-out.json`,
        '/script.js',
      ])
    }

    proc.stdout?.on('data', (d: Buffer) => { 
      stdout += d.toString() 
      console.log('[k6] stdout chunk:', d.toString().substring(0, 100))
    })
    proc.stderr?.on('data', (d: Buffer) => { 
      stderr += d.toString() 
      console.log('[k6] stderr chunk:', d.toString().substring(0, 100))
    })

    proc.on('close', (code: number | null) => {
      console.log('[k6] Process closed with code:', code)
      clearTimeout(timeout)
      try { unlinkSync(scriptPath) } catch {}
      if (!resolved) {
        resolved = true
        resolve({ code: code ?? -1, stdout, stderr })
      }
    })

    proc.on('error', (err: Error) => {
      console.log('[k6] Process error:', err.message)
      clearTimeout(timeout)
      try { unlinkSync(scriptPath) } catch {}
      if (!resolved) {
        resolved = true
        resolve({ code: -1, stdout, stderr: err.message })
      }
    })
  })
}

export function parseK6Output(stdout: string): any {
  const result: any = {
    totalRequests: 0,
    successRate: 0,
    failureRate: 0,
    avgResponseTime: 0,
    p95ResponseTime: 0,
    p99ResponseTime: 0,
    minResponseTime: 0,
    maxResponseTime: 0,
    rps: 0,
    failedRequests: 0,
    passedChecks: 0,
    failedChecks: 0,
    raw: stdout,
  }

  // Strip ANSI color codes
  const clean = stdout.replace(/\x1b\[[0-9;]*m/g, '')

  // http_reqs......................: 170    56.28/s
  const reqMatch = clean.match(/http_reqs\.+:\s+([\d,]+)\s+([\d.]+)\/s/)
  if (reqMatch) {
    result.totalRequests = parseInt(reqMatch[1]!.replace(/,/g, ''))
    result.rps = parseFloat(reqMatch[2]!)
  }

  // http_req_duration..............: avg=98.02ms min=84.15ms med=88.43ms max=1.9s p(90)=91.56ms p(95)=92.91ms
  const durMatch = clean.match(/http_req_duration\.+:\s+avg=([\d.]+)ms\s+min=([\d.]+)ms\s+med=([\d.]+)ms\s+max=([\d.]+)(ms|s)\s+p\(90\)=([\d.]+)ms\s+p\(95\)=([\d.]+)ms/)
  if (durMatch) {
    result.avgResponseTime = parseFloat(durMatch[1]!)
    result.minResponseTime = parseFloat(durMatch[2]!)
    result.p95ResponseTime = parseFloat(durMatch[6]!)
    const maxVal = parseFloat(durMatch[4]!)
    result.maxResponseTime = durMatch[5] === 's' ? maxVal * 1000 : maxVal
  }

  // checks_succeeded...: 100.00% 170 out of 170
  const checksPassed = clean.match(/checks_succeeded\.+:\s+([\d.]+)%\s+(\d+)\s+out\s+of\s+(\d+)/)
  if (checksPassed) {
    result.passedChecks = parseInt(checksPassed[2]!)
    result.failedChecks = parseInt(checksPassed[3]!) - parseInt(checksPassed[2]!)
  }

  // iterations.....................: 170    56.28/s
  const iterMatch = clean.match(/iterations\.+:\s+([\d,]+)\s+([\d.]+)\/s/)
  if (iterMatch && iterMatch[1]) {
    const total = parseInt(iterMatch[1].replace(/,/g, ''))
    if (result.totalRequests === 0) result.totalRequests = total
  }

  // http_req_failed................: 0.00%  0 out of 170
  const failMatch = clean.match(/http_req_failed\.+:\s+([\d.]+)%\s+(\d+)\s+out\s+of\s+(\d+)/)
  if (failMatch) {
    result.failedRequests = parseInt(failMatch[2]!)
    if (result.totalRequests > 0 && result.successRate === 0) {
      result.successRate = ((result.totalRequests - result.failedRequests) / result.totalRequests) * 100
    }
  }

  if (result.successRate === 0 && result.totalRequests > 0 && result.passedChecks > 0) {
    result.successRate = ((result.passedChecks / (result.passedChecks + result.failedChecks)) * 100) || 100
  }
  result.failureRate = 100 - result.successRate

  return result
}

export async function getOpenCodeModels(): Promise<string[]> {
  const OPENCODE_BIN = process.env.OPENCODE_BIN || 'opencode'
  return new Promise((resolve) => {
    const proc = spawn(OPENCODE_BIN, ['models'], {
      env: { ...process.env, PATH: `${process.env.HOME}/.opencode/bin:${process.env.PATH}` },
    })
    let output = ''
    proc.stdout?.on('data', (d: Buffer) => { output += d.toString() })
    proc.on('close', () => {
      const models = output.split('\n')
        .map((l: string) => l.trim())
        .filter((l: string) => l.includes('/') && !l.startsWith('─') && !l.startsWith('┄'))
      resolve(models)
    })
    proc.on('error', () => resolve([]))
  })
}
