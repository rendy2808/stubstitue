<template>
  <div class="loadtest-page">
    <div class="loadtest-header">
      <h2 class="page-title">Load Test</h2>
      <span class="page-subtitle">Run k6-powered load tests against any endpoint</span>
    </div>

    <div class="loadtest-tabs">
      <button v-for="tab in pageTabs" :key="tab.id" class="lt-tab" :class="{ active: activePage === tab.id }" @click="activePage = tab.id">
        {{ tab.label }}
        <span v-if="tab.badge" class="lt-tab-badge">{{ tab.badge }}</span>
      </button>
    </div>

    <div class="loadtest-body">

      <div v-if="activePage === 'config'" class="config-layout">
        <div class="config-form">

          <div class="form-section">
            <div class="section-label">Context</div>
            <div class="form-field">
              <label class="form-label">Project <span class="form-hint">optional, for quick-fill</span></label>
              <select v-model="selectedProjectId" class="select" @change="onProjectChange">
                <option value="">None (standalone)</option>
                <option v-for="p in projects" :key="p._id" :value="p._id">{{ p.name }}</option>
              </select>
            </div>
            <div class="quick-targets" v-if="projectRoutes.length">
              <span class="qt-label">Quick fill from routes:</span>
              <button v-for="r in projectRoutes" :key="r._id" class="qt-btn" @click="fillFromRoute(r)">
                <span :class="`method-badge badge-${r.method}`" style="font-size:9px;padding:1px 4px">{{ r.method }}</span>
                {{ r.path }}
              </button>
            </div>
          </div>

          <div class="form-section">
            <div class="section-label">Target</div>
            <div class="form-row">
              <div class="form-field" style="flex:0 0 120px">
                <label class="form-label">Method</label>
                <select v-model="form.method" class="select">
                  <option v-for="m in methods" :key="m">{{ m }}</option>
                </select>
              </div>
              <div class="form-field">
                <label class="form-label">Target URL <span class="req">*</span></label>
                <input v-model="form.targetUrl" class="input mono" placeholder="http://localhost:3000/api/mock/myproject/users" />
              </div>
            </div>
          </div>

          <div class="form-section">
            <div class="section-label">Load Profile</div>
            <div class="form-row-3">
              <div class="form-field">
                <label class="form-label">RPS <span class="form-hint">requests/sec</span></label>
                <input v-model.number="form.rps" type="number" class="input mono" min="0" placeholder="50" />
              </div>
              <div class="form-field">
                <label class="form-label">Duration</label>
                <input v-model="form.duration" class="input mono" placeholder="30s" />
              </div>
              <div class="form-field">
                <label class="form-label">VUs <span class="form-hint">virtual users</span></label>
                <input v-model.number="form.vus" type="number" class="input mono" min="0" placeholder="10" />
              </div>
            </div>
          </div>

          <div class="form-section">
            <div class="section-label">
              Request Configuration
              <span class="section-hint">Optional</span>
            </div>
            <div class="form-field">
              <label class="form-label">Headers <span class="form-hint">JSON format</span></label>
              <textarea v-model="form.headers" class="textarea mono" rows="3" placeholder='{"Authorization": "Bearer token", "Content-Type": "application/json"}' spellcheck="false" />
            </div>
            <div class="form-field" v-if="['POST','PUT','PATCH'].includes(form.method)">
              <label class="form-label">Request Body</label>
              <textarea v-model="form.body" class="textarea mono" rows="5" placeholder='{"key": "value"}' spellcheck="false" />
            </div>
          </div>

          <div class="form-section">
            <div class="section-label">AI Assistant</div>
            <div class="ai-toggle-row">
              <label class="switch">
                <input type="checkbox" v-model="form.useAI" />
                <span class="switch-track" :class="{ on: form.useAI }">
                  <span class="switch-thumb" />
                </span>
                <span class="switch-label">{{ form.useAI ? 'ENABLED' : 'DISABLED' }}</span>
              </label>
              <span class="ai-desc">Let AI determine optimal parameters and analyze results</span>
            </div>

            <div v-if="form.useAI" class="ai-fields fade-in">
              <div class="form-field">
                <label class="form-label">Model</label>
                <select v-model="form.aiModel" class="select mono" style="font-size:12px">
                  <option value="" disabled>Select a model</option>
                  <option v-for="m in availableModels" :key="m" :value="m">{{ m }}</option>
                </select>
                <span v-if="modelsLoading" class="form-hint">Loading models...</span>
              </div>
              <div class="form-field">
                <label class="form-label">Server Spec <span class="form-hint">CPU, RAM, etc.</span></label>
                <input v-model="form.serverSpec" class="input" placeholder="e.g., 4 CPU, 8GB RAM, AWS t3.medium" />
              </div>
            </div>
          </div>

          <div class="form-actions">
            <button class="btn btn-secondary" @click="showSaveModal = true" :disabled="running">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17,21 17,13 7,13 7,21"/></svg>
              Save Config
            </button>
            <button v-if="form.useAI && aiRunning" class="btn btn-danger" @click="stopAI">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="6" y="6" width="12" height="12"/></svg>
              Stop AI
            </button>
            <button v-else class="btn btn-primary" @click="runTest" :disabled="running || !form.targetUrl">
              <svg v-if="!running" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polygon points="5,3 19,12 5,21"/></svg>
              {{ running ? 'Running...' : form.useAI ? 'Run with AI' : 'Run Test' }}
            </button>
          </div>
        </div>

        <div class="config-side">
          <div v-if="!form.useAI" class="side-card">
            <div class="side-card-title">Test Summary</div>
            <div class="summary-grid">
              <div class="summary-item">
                <span class="si-label">Method</span>
                <span :class="`method-badge badge-${form.method}`" style="font-size:10px">{{ form.method }}</span>
              </div>
              <div class="summary-item">
                <span class="si-label">Target</span>
                <span class="si-value mono">{{ form.targetUrl || '—' }}</span>
              </div>
              <div class="summary-item">
                <span class="si-label">RPS</span>
                <span class="si-value mono">{{ form.rps || 'Auto' }}</span>
              </div>
              <div class="summary-item">
                <span class="si-label">Duration</span>
                <span class="si-value mono">{{ form.duration || 'Auto' }}</span>
              </div>
              <div class="summary-item">
                <span class="si-label">VUs</span>
                <span class="si-value mono">{{ form.vus || 'Auto' }}</span>
              </div>
              <div class="summary-item">
                <span class="si-label">AI</span>
                <span class="si-value" style="color:var(--text-dim)">Disabled</span>
              </div>
            </div>
          </div>

          <div v-else class="side-card ai-side">
            <div class="side-card-title" style="color:var(--ph-purple)">AI Configuration</div>
            <div class="summary-grid">
              <div class="summary-item">
                <span class="si-label">Model</span>
                <span class="si-value mono" style="font-size:11px">{{ form.aiModel || '—' }}</span>
              </div>
              <div class="summary-item">
                <span class="si-label">Server</span>
                <span class="si-value">{{ form.serverSpec || 'Not specified' }}</span>
              </div>
              <div class="summary-item">
                <span class="si-label">AI fills</span>
                <span class="si-value" style="color:var(--ph-purple)">
                  {{ aiFillList }}
                </span>
              </div>
            </div>
          </div>

          <div class="side-card" v-if="lastResult">
            <div class="side-card-title">Last Result</div>
            <div class="result-mini">
              <div class="rm-row">
                <span :class="lastResult.successRate >= 95 ? 'rm-pass' : 'rm-fail'">
                  {{ lastResult.successRate >= 95 ? 'PASS' : 'FAIL' }}
                </span>
                <span class="rm-rate">{{ lastResult.successRate.toFixed(1) }}% success</span>
              </div>
              <div class="rm-row">
                <span class="rm-label">Requests</span>
                <span class="rm-val">{{ lastResult.totalRequests }}</span>
              </div>
              <div class="rm-row">
                <span class="rm-label">Avg RT</span>
                <span class="rm-val">{{ lastResult.avgResponseTime.toFixed(0) }}ms</span>
              </div>
              <div class="rm-row">
                <span class="rm-label">P95 RT</span>
                <span class="rm-val">{{ lastResult.p95ResponseTime.toFixed(0) }}ms</span>
              </div>
              <div class="rm-row">
                <span class="rm-label">RPS</span>
                <span class="rm-val">{{ lastResult.rps.toFixed(1) }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div v-if="activePage === 'saved'" class="saved-layout">
        <div v-if="savedConfigs.length === 0" class="empty-state">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17,21 17,13 7,13 7,21"/></svg>
          <p>No saved configurations yet</p>
          <span>Save a test config to reuse it anytime</span>
        </div>
        <div v-else class="saved-list">
          <div v-for="cfg in savedConfigs" :key="cfg._id" class="saved-card" @click="loadSavedConfig(cfg)">
            <div class="sc-top">
              <span class="sc-name">{{ cfg.name }}</span>
              <div class="sc-actions">
                <button class="btn btn-primary btn-xs" @click.stop="runSavedConfig(cfg)">Run</button>
                <button class="btn btn-danger btn-xs" @click.stop="deleteSavedConfig(cfg._id)">Delete</button>
              </div>
            </div>
            <div class="sc-meta">
              <span :class="`method-badge badge-${cfg.method}`" style="font-size:9px;padding:1px 5px">{{ cfg.method }}</span>
              <span class="sc-url mono">{{ cfg.targetUrl }}</span>
            </div>
            <div class="sc-params">
              <span class="sc-param">RPS: {{ cfg.rps || 'Auto' }}</span>
              <span class="sc-param">Duration: {{ cfg.duration || 'Auto' }}</span>
              <span class="sc-param">VUs: {{ cfg.vus || 'Auto' }}</span>
              <span v-if="cfg.useAI" class="sc-param sc-ai">AI: {{ cfg.aiModel }}</span>
            </div>
            <div v-if="cfg.lastResult" class="sc-result">
              <span :class="cfg.lastResult.successRate >= 95 ? 'rm-pass' : 'rm-fail'">
                {{ cfg.lastResult.successRate.toFixed(1) }}% success
              </span>
              <span class="sc-result-detail">{{ cfg.lastResult.totalRequests }} reqs · {{ cfg.lastResult.avgResponseTime.toFixed(0) }}ms avg</span>
            </div>
          </div>
        </div>
      </div>

      <div v-if="activePage === 'results'" class="results-layout">
        <div v-if="!lastResult" class="empty-state">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
          <p>No results yet</p>
          <span>Run a load test to see results here</span>
        </div>
        <div v-else class="results-content">
          <div class="result-status-bar" :class="lastResult.successRate >= 95 ? 'pass' : 'fail'">
            <span class="rsb-icon">{{ lastResult.successRate >= 95 ? '✓' : '✗' }}</span>
            <span class="rsb-text">{{ lastResult.successRate >= 95 ? 'TEST PASSED' : 'TEST FAILED' }}</span>
            <span class="rsb-rate">{{ lastResult.successRate.toFixed(1) }}% success rate</span>
          </div>

          <div class="metrics-grid">
            <div class="metric-card">
              <div class="mc-label">Total Requests</div>
              <div class="mc-value">{{ lastResult.totalRequests }}</div>
            </div>
            <div class="metric-card">
              <div class="mc-label">Requests/sec</div>
              <div class="mc-value">{{ lastResult.rps.toFixed(1) }}</div>
            </div>
            <div class="metric-card">
              <div class="mc-label">Avg Response</div>
              <div class="mc-value">{{ lastResult.avgResponseTime.toFixed(0) }}<span class="mc-unit">ms</span></div>
            </div>
            <div class="metric-card">
              <div class="mc-label">P95 Response</div>
              <div class="mc-value">{{ lastResult.p95ResponseTime.toFixed(0) }}<span class="mc-unit">ms</span></div>
            </div>
            <div class="metric-card">
              <div class="mc-label">Min Response</div>
              <div class="mc-value">{{ lastResult.minResponseTime.toFixed(0) }}<span class="mc-unit">ms</span></div>
            </div>
            <div class="metric-card">
              <div class="mc-label">Max Response</div>
              <div class="mc-value">{{ lastResult.maxResponseTime.toFixed(0) }}<span class="mc-unit">ms</span></div>
            </div>
            <div class="metric-card">
              <div class="mc-label">Passed Checks</div>
              <div class="mc-value" style="color:var(--ph-green)">{{ lastResult.passedChecks }}</div>
            </div>
            <div class="metric-card">
              <div class="mc-label">Failed Checks</div>
              <div class="mc-value" :style="{ color: lastResult.failedChecks > 0 ? 'var(--ph-red)' : 'var(--text-dim)' }">{{ lastResult.failedChecks }}</div>
            </div>
          </div>

          <div v-if="aiAnalysis" class="ai-analysis-section">
            <div class="ais-header">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--ph-purple)" stroke-width="2"><path d="M12 2a10 10 0 1 0 10 10H12V2z"/><path d="M12 2a10 10 0 0 1 10 10"/></svg>
              <span>AI Analysis</span>
            </div>
            <div class="ais-body mono">{{ aiAnalysis }}</div>
          </div>

          <div v-if="lastResult.raw" class="raw-output-section">
            <div class="ros-header" @click="showRaw = !showRaw">
              <span>Raw k6 Output</span>
              <svg :class="{ rotated: showRaw }" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6,9 12,15 18,9"/></svg>
            </div>
            <div v-if="showRaw" class="ros-body mono">{{ lastResult.raw }}</div>
          </div>
        </div>
      </div>

      <div v-if="activePage === 'terminal' && form.useAI" class="terminal-layout">
        <div class="terminal-header">
          <span class="th-dot" :class="{ active: aiRunning }" />
          <span class="th-title">OpenCode Terminal</span>
          <span class="th-model mono">{{ form.aiModel }}</span>
          <span v-if="aiPhase" class="th-phase">{{ aiPhase }}</span>
        </div>
        <div class="terminal-body mono" ref="terminalEl">
          <div v-if="terminalLines.length === 0" class="term-empty">
            <span class="term-warming">Warming up AI...</span>
            <span class="term-warming-hint">Initializing opencode with {{ form.aiModel }}</span>
          </div>
          <div v-for="(line, i) in terminalLines" :key="i" class="term-line" :class="line.type">
            <span v-if="line.type === 'system'" class="term-system">{{ line.text }}</span>
            <span v-else-if="line.type === 'error'" class="term-error">{{ line.text }}</span>
            <span v-else>{{ line.text }}</span>
          </div>
          <div v-if="aiRunning" class="term-cursor">█</div>
        </div>
      </div>
    </div>

    <Teleport to="body">
      <div v-if="showSaveModal" class="modal-backdrop" @click.self="showSaveModal = false">
        <div class="modal fade-in">
          <div class="modal-header">
            <span style="font-size:14px;font-weight:600">Save Test Config</span>
          </div>
          <form @submit.prevent="saveConfig" class="modal-form">
            <div class="form-field">
              <label class="form-label">Config Name <span class="req">*</span></label>
              <input v-model="saveForm.name" class="input" placeholder="e.g., Users API stress test" required />
            </div>
            <div class="modal-actions">
              <button type="button" class="btn btn-secondary" @click="showSaveModal = false">Cancel</button>
              <button type="submit" class="btn btn-primary" :disabled="savingConfig">{{ savingConfig ? 'Saving...' : 'Save' }}</button>
            </div>
          </form>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { useProjectStore } from '~/stores/project'

const store = useProjectStore()

const methods = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']
const activePage = ref('config')
const running = ref(false)
const aiRunning = ref(false)
const aiPhase = ref('')
const showRaw = ref(false)

const projects = ref<any[]>([])
const selectedProjectId = ref('')
const projectRoutes = ref<any[]>([])

const form = reactive({
  targetUrl: '',
  method: 'GET',
  headers: '',
  body: '',
  rps: null as number | null,
  duration: '',
  vus: null as number | null,
  useAI: false,
  aiModel: '',
  serverSpec: '',
})

const pageTabs = computed(() => {
  const tabs = [
    { id: 'config', label: 'Config' },
    { id: 'saved', label: 'Saved', badge: savedConfigs.value.length || undefined },
    { id: 'results', label: 'Results' },
  ]
  if (form.useAI) tabs.push({ id: 'terminal', label: 'AI Terminal' })
  return tabs
})

const availableModels = ref<string[]>([])
const modelsLoading = ref(false)
const savedConfigs = ref<any[]>([])
const lastResult = ref<any>(null)
const aiAnalysis = ref('')
const terminalLines = ref<{ text: string; type: string }[]>([])
const terminalEl = ref<HTMLElement | null>(null)
const showSaveModal = ref(false)
const savingConfig = ref(false)
const saveForm = reactive({ name: '' })

const aiFillList = computed(() => {
  const missing: string[] = []
  if (!form.rps) missing.push('RPS')
  if (!form.duration) missing.push('Duration')
  if (!form.vus) missing.push('VUs')
  return missing.length ? missing.join(', ') : 'All set'
})

watch(() => form.useAI, async (val) => {
  if (val && availableModels.value.length === 0) {
    modelsLoading.value = true
    try {
      const res = await $fetch('/api/loadtest/models')
      availableModels.value = (res as any).models || []
      if (availableModels.value.length && !form.aiModel) {
        form.aiModel = availableModels.value[0] || ''
      }
    } catch {}
    modelsLoading.value = false
  }
  if (val && activePage.value !== 'config') {
    activePage.value = 'terminal'
  }
})

async function loadProjects() {
  try {
    projects.value = await $fetch('/api/projects')
  } catch {}
}

async function onProjectChange() {
  projectRoutes.value = []
  if (selectedProjectId.value) {
    try {
      projectRoutes.value = await $fetch('/api/routes', { query: { projectId: selectedProjectId.value } })
    } catch {}
  }
}

async function loadSavedConfigs() {
  try {
    const query = selectedProjectId.value ? { projectId: selectedProjectId.value } : {}
    savedConfigs.value = await $fetch('/api/loadtest', { query })
  } catch {}
}

function fillFromRoute(r: any) {
  const project = projects.value.find(p => p._id === selectedProjectId.value)
  if (!project) return
  const base = typeof window !== 'undefined' ? window.location.origin : ''
  form.targetUrl = `${base}/api/mock/${project.slug}${r.path}`
  form.method = r.method
  if (r.requestHeaders?.length) {
    const h: Record<string, string> = {}
    r.requestHeaders.filter((x: any) => x.enabled).forEach((x: any) => { h[x.key] = x.value })
    form.headers = JSON.stringify(h, null, 2)
  }
}

async function runTest() {
  if (!form.targetUrl) return
  running.value = true
  lastResult.value = null
  aiAnalysis.value = ''
  terminalLines.value = []

  if (form.useAI) {
    activePage.value = 'terminal'
    aiRunning.value = true
    aiPhase.value = 'Initializing AI...'

    addTerminalLine('system', `Starting AI analysis with model: ${form.aiModel}`)
    addTerminalLine('system', `Target: ${form.method} ${form.targetUrl}`)
    if (form.serverSpec) addTerminalLine('system', `Server: ${form.serverSpec}`)
    addTerminalLine('system', '---')

    try {
      const res = await fetch('/api/loadtest/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetUrl: form.targetUrl,
          method: form.method,
          headers: form.headers,
          body: form.body,
          rps: form.rps,
          duration: form.duration,
          vus: form.vus,
          aiModel: form.aiModel,
          serverSpec: form.serverSpec,
        }),
      })

      const reader = res.body?.getReader()
      const decoder = new TextDecoder()
      let buf = ''

      if (reader) {
        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          buf += decoder.decode(value, { stream: true })
          const parts = buf.split('\n')
          buf = parts.pop() || ''
          for (const part of parts) {
            if (part.startsWith('data: ')) {
              try {
                const data = JSON.parse(part.slice(6))
                handleAIEvent(data)
              } catch {}
            }
          }
        }
      }
    } catch (err: any) {
      addTerminalLine('error', `Error: ${err.message}`)
    }

    aiRunning.value = false
    aiPhase.value = ''
  } else {
    try {
      const result = await $fetch('/api/loadtest/execute', {
        method: 'POST',
        body: {
          targetUrl: form.targetUrl,
          method: form.method,
          headers: form.headers,
          body: form.body,
          rps: form.rps || 50,
          duration: form.duration || '30s',
          vus: form.vus || 10,
        },
      })
      lastResult.value = result
      activePage.value = 'results'
    } catch (err: any) {
      lastResult.value = {
        totalRequests: 0, successRate: 0, failureRate: 100,
        avgResponseTime: 0, p95ResponseTime: 0, minResponseTime: 0, maxResponseTime: 0,
        rps: 0, failedRequests: 0, passedChecks: 0, failedChecks: 0,
        raw: err?.data?.message || err.message || 'Unknown error',
      }
      activePage.value = 'results'
    }
  }

  running.value = false
}

function extractText(raw: string): string {
  const lines = raw.split('\n')
  const texts: string[] = []
  for (const line of lines) {
    if (!line.trim()) continue
    try {
      const json = JSON.parse(line)
      if (json.type === 'text' && json.part?.text) {
        texts.push(json.part.text)
      }
    } catch {
      texts.push(line)
    }
  }
  return texts.join('')
}

function handleAIEvent(data: any) {
  switch (data.type) {
    case 'start':
      aiPhase.value = `Phase: ${data.phase}`
      break
    case 'output':
      addTerminalLine('output', data.text)
      break
    case 'log':
      addTerminalLine('log', data.text)
      break
    case 'params':
      addTerminalLine('system', `Parameters determined: RPS=${data.rps}, Duration=${data.duration}, VUs=${data.vus}`)
      form.rps = data.rps
      form.duration = data.duration
      form.vus = data.vus
      break
    case 'k6_start':
      aiPhase.value = 'Running k6...'
      addTerminalLine('system', data.message)
      break
    case 'k6_done':
      aiPhase.value = 'k6 complete'
      lastResult.value = data.results
      addTerminalLine('system', 'k6 test complete. Awaiting AI analysis...')
      break
    case 'analysis_start':
      aiPhase.value = 'Analyzing results...'
      addTerminalLine('system', '--- AI Analysis ---')
      break
    case 'done':
      aiPhase.value = 'Complete'
      addTerminalLine('system', '--- Done ---')
      if (data.results) {
        lastResult.value = data.results
      }
      if (data.analysis) {
        aiAnalysis.value = extractText(data.analysis)
      }
      activePage.value = 'results'
      break
    case 'error':
      addTerminalLine('error', data.text)
      break
  }
}

function addTerminalLine(type: string, text: string) {
  terminalLines.value.push({ text, type })
  if (terminalLines.value.length > 500) {
    terminalLines.value = terminalLines.value.slice(-400)
  }
  nextTick(() => {
    if (terminalEl.value) {
      terminalEl.value.scrollTop = terminalEl.value.scrollHeight
    }
  })
}

async function stopAI() {
  try {
    await $fetch('/api/loadtest/kill', { method: 'POST', body: { sessionId: 'current' } })
  } catch {}
  aiRunning.value = false
  aiPhase.value = ''
  addTerminalLine('system', 'AI process terminated by user.')
}

async function saveConfig() {
  if (!saveForm.name) return
  savingConfig.value = true
  try {
    await $fetch('/api/loadtest', {
      method: 'POST',
      body: {
        projectId: selectedProjectId.value || null,
        name: saveForm.name,
        targetUrl: form.targetUrl,
        method: form.method,
        headers: form.headers,
        body: form.body,
        rps: form.rps,
        duration: form.duration,
        vus: form.vus,
        useAI: form.useAI,
        aiModel: form.aiModel,
        serverSpec: form.serverSpec,
      },
    })
    showSaveModal.value = false
    saveForm.name = ''
    await loadSavedConfigs()
  } catch {}
  savingConfig.value = false
}

function loadSavedConfig(cfg: any) {
  form.targetUrl = cfg.targetUrl
  form.method = cfg.method
  form.headers = cfg.headers || ''
  form.body = cfg.body || ''
  form.rps = cfg.rps
  form.duration = cfg.duration
  form.vus = cfg.vus
  form.useAI = cfg.useAI || false
  form.aiModel = cfg.aiModel || ''
  form.serverSpec = cfg.serverSpec || ''
  if (cfg.lastResult) lastResult.value = cfg.lastResult
  if (cfg.projectId) selectedProjectId.value = cfg.projectId
  activePage.value = 'config'
}

async function runSavedConfig(cfg: any) {
  loadSavedConfig(cfg)
  await nextTick()
  runTest()
}

async function deleteSavedConfig(id: string) {
  try {
    await $fetch(`/api/loadtest/${id}`, { method: 'DELETE' })
    savedConfigs.value = savedConfigs.value.filter(c => c._id !== id)
  } catch {}
}

onMounted(() => {
  loadProjects()
  loadSavedConfigs()
})
</script>

<style scoped>
.loadtest-page { padding: 24px; max-width: 1200px; margin: 0 auto; }

.loadtest-header { margin-bottom: 20px; }
.page-title { font-size: 18px; font-weight: 700; color: var(--text-primary); }
.page-subtitle { font-size: 13px; color: var(--text-secondary); margin-top: 4px; }

.loadtest-tabs {
  display: flex; gap: 0; border-bottom: 1px solid var(--border-dim); margin-bottom: 20px;
}
.lt-tab {
  display: flex; align-items: center; gap: 6px;
  padding: 9px 16px; background: none; border: none; cursor: pointer;
  font-family: var(--font-mono); font-size: 11px; font-weight: 600;
  color: var(--text-dim); border-bottom: 2px solid transparent;
  margin-bottom: -1px; transition: all 0.12s; text-transform: uppercase; letter-spacing: 0.05em;
}
.lt-tab:hover { color: var(--text-secondary); }
.lt-tab.active { color: var(--ph-green); border-bottom-color: var(--ph-green); }
.lt-tab-badge {
  font-size: 9px; background: var(--bg-elevated); color: var(--text-dim);
  padding: 1px 5px; border-radius: 10px;
}

.loadtest-body { min-height: 400px; }

.config-layout { display: flex; gap: 24px; align-items: flex-start; }
.config-form { flex: 1; display: flex; flex-direction: column; gap: 20px; max-width: 700px; }
.config-side { width: 280px; min-width: 280px; display: flex; flex-direction: column; gap: 14px; position: sticky; top: 24px; }

.form-section { display: flex; flex-direction: column; gap: 12px; }

.section-label {
  font-family: var(--font-mono); font-size: 10px; font-weight: 700;
  color: var(--text-dim); text-transform: uppercase; letter-spacing: 0.12em;
  padding-bottom: 8px; border-bottom: 1px solid var(--border-dim);
  display: flex; align-items: center; gap: 8px;
}
.section-hint { font-weight: 400; color: var(--text-dim); text-transform: none; letter-spacing: 0; font-size: 11px; }

.form-field { display: flex; flex-direction: column; gap: 5px; flex: 1; }
.form-row { display: flex; gap: 10px; align-items: flex-end; }
.form-row-3 { display: flex; gap: 10px; align-items: flex-end; }

.form-label {
  font-size: 10px; font-weight: 600; letter-spacing: 0.08em;
  color: var(--text-secondary); text-transform: uppercase; font-family: var(--font-mono);
}
.form-hint { font-weight: 400; color: var(--text-dim); text-transform: none; letter-spacing: 0; }
.req { color: var(--ph-red); }

.quick-targets { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.qt-label { font-size: 10px; color: var(--text-dim); font-family: var(--font-mono); }
.qt-btn {
  display: flex; align-items: center; gap: 4px;
  padding: 3px 8px; background: var(--bg-surface); border: 1px solid var(--border-dim);
  border-radius: var(--radius-sm); cursor: pointer; font-size: 11px;
  color: var(--text-secondary); font-family: var(--font-mono); transition: all 0.1s;
}
.qt-btn:hover { border-color: var(--ph-green-dim); color: var(--ph-green); }

.ai-toggle-row { display: flex; align-items: center; gap: 12px; }
.ai-desc { font-size: 12px; color: var(--text-secondary); }

.ai-fields { display: flex; flex-direction: column; gap: 12px; padding-top: 8px; }

.form-actions { display: flex; justify-content: flex-end; gap: 8px; padding-top: 8px; }

.switch { display: flex; align-items: center; gap: 8px; cursor: pointer; user-select: none; }
.switch input { display: none; }
.switch-track {
  width: 36px; height: 20px; border-radius: 10px;
  background: var(--bg-elevated); border: 1px solid var(--border-bright);
  position: relative; transition: all 0.2s; display: flex; align-items: center; padding: 2px;
}
.switch-track.on { background: var(--ph-green-glow); border-color: var(--ph-green-dim); }
.switch-thumb {
  width: 14px; height: 14px; border-radius: 50%; background: var(--text-dim); transition: all 0.2s;
}
.switch-track.on .switch-thumb { transform: translateX(16px); background: var(--ph-green); }
.switch-label { font-family: var(--font-mono); font-size: 10px; font-weight: 700; color: var(--text-dim); letter-spacing: 0.1em; }
.switch-track.on + .switch-label { color: var(--ph-green); }

.side-card {
  background: var(--bg-surface); border: 1px solid var(--border-base);
  border-radius: var(--radius-lg); padding: 14px;
}
.side-card-title {
  font-family: var(--font-mono); font-size: 10px; font-weight: 700;
  color: var(--text-dim); text-transform: uppercase; letter-spacing: 0.1em; margin-bottom: 12px;
}
.ai-side { border-color: rgba(179,102,255,0.2); }

.summary-grid { display: flex; flex-direction: column; gap: 8px; }
.summary-item { display: flex; justify-content: space-between; align-items: center; }
.si-label { font-size: 10px; color: var(--text-dim); font-family: var(--font-mono); text-transform: uppercase; letter-spacing: 0.05em; }
.si-value { font-size: 12px; color: var(--text-primary); font-family: var(--font-mono); }

.result-mini { display: flex; flex-direction: column; gap: 6px; }
.rm-row { display: flex; justify-content: space-between; align-items: center; }
.rm-label { font-size: 11px; color: var(--text-dim); }
.rm-val { font-size: 12px; color: var(--text-primary); font-family: var(--font-mono); }
.rm-pass { color: var(--ph-green); font-weight: 700; font-family: var(--font-mono); font-size: 12px; }
.rm-fail { color: var(--ph-red); font-weight: 700; font-family: var(--font-mono); font-size: 12px; }
.rm-rate { font-size: 12px; color: var(--text-secondary); font-family: var(--font-mono); }

.empty-state {
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  gap: 8px; padding: 60px 20px; color: var(--text-dim);
  border: 1px dashed var(--border-dim); border-radius: var(--radius-lg);
}
.empty-state p { font-size: 14px; font-weight: 600; color: var(--text-secondary); margin: 0; }
.empty-state span { font-size: 12px; }

.saved-list { display: flex; flex-direction: column; gap: 10px; max-width: 800px; }
.saved-card {
  background: var(--bg-surface); border: 1px solid var(--border-base);
  border-radius: var(--radius-lg); padding: 14px; cursor: pointer; transition: all 0.12s;
}
.saved-card:hover { border-color: var(--ph-green-dim); background: var(--bg-hover); }
.sc-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
.sc-name { font-size: 14px; font-weight: 600; color: var(--text-primary); }
.sc-actions { display: flex; gap: 6px; }
.sc-meta { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; }
.sc-url { font-size: 12px; color: var(--ph-cyan-dim); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sc-params { display: flex; gap: 12px; flex-wrap: wrap; margin-bottom: 6px; }
.sc-param { font-size: 11px; color: var(--text-dim); font-family: var(--font-mono); }
.sc-ai { color: var(--ph-purple); }
.sc-result { display: flex; align-items: center; gap: 8px; padding-top: 6px; border-top: 1px solid var(--border-dim); }
.sc-result-detail { font-size: 11px; color: var(--text-dim); font-family: var(--font-mono); }

.results-content { display: flex; flex-direction: column; gap: 20px; max-width: 900px; }

.result-status-bar {
  display: flex; align-items: center; gap: 12px; padding: 16px 20px;
  border-radius: var(--radius-lg); border: 1px solid;
}
.result-status-bar.pass { background: var(--ph-green-glow); border-color: var(--ph-green-dim); }
.result-status-bar.fail { background: var(--ph-red-glow); border-color: rgba(255,68,102,0.3); }
.rsb-icon { font-size: 20px; font-weight: 700; }
.rsb-text { font-size: 16px; font-weight: 700; font-family: var(--font-mono); }
.pass .rsb-icon, .pass .rsb-text { color: var(--ph-green); }
.fail .rsb-icon, .fail .rsb-text { color: var(--ph-red); }
.rsb-rate { font-size: 13px; color: var(--text-secondary); margin-left: auto; font-family: var(--font-mono); }

.metrics-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; }
.metric-card {
  background: var(--bg-surface); border: 1px solid var(--border-base);
  border-radius: var(--radius-lg); padding: 14px;
}
.mc-label { font-size: 10px; color: var(--text-dim); font-family: var(--font-mono); text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 6px; }
.mc-value { font-size: 22px; font-weight: 700; color: var(--text-primary); font-family: var(--font-mono); }
.mc-unit { font-size: 12px; font-weight: 400; color: var(--text-dim); margin-left: 2px; }

.ai-analysis-section {
  background: var(--bg-surface); border: 1px solid rgba(179,102,255,0.2);
  border-radius: var(--radius-lg); overflow: hidden;
}
.ais-header {
  display: flex; align-items: center; gap: 8px; padding: 12px 16px;
  font-family: var(--font-mono); font-size: 11px; font-weight: 700;
  color: var(--ph-purple); text-transform: uppercase; letter-spacing: 0.08em;
  border-bottom: 1px solid rgba(179,102,255,0.15);
}
.ais-body { padding: 16px; font-size: 12px; color: var(--text-secondary); line-height: 1.7; white-space: pre-wrap; }

.raw-output-section {
  background: var(--bg-surface); border: 1px solid var(--border-base);
  border-radius: var(--radius-lg); overflow: hidden;
}
.ros-header {
  display: flex; align-items: center; justify-content: space-between;
  padding: 10px 16px; cursor: pointer;
  font-family: var(--font-mono); font-size: 11px; font-weight: 600;
  color: var(--text-dim); text-transform: uppercase; letter-spacing: 0.08em;
}
.ros-header svg { transition: transform 0.2s; }
.ros-header svg.rotated { transform: rotate(180deg); }
.ros-body { padding: 16px; font-size: 11px; color: var(--text-dim); line-height: 1.6; white-space: pre-wrap; max-height: 400px; overflow-y: auto; border-top: 1px solid var(--border-dim); }

.terminal-layout { display: flex; flex-direction: column; }
.terminal-header {
  display: flex; align-items: center; gap: 10px; padding: 10px 16px;
  background: var(--bg-surface); border: 1px solid var(--border-base);
  border-radius: var(--radius-lg) var(--radius-lg) 0 0;
}
.th-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--text-dim); }
.th-dot.active { background: var(--ph-green); box-shadow: 0 0 6px var(--ph-green); animation: pulse 1.5s infinite; }
.th-title { font-family: var(--font-mono); font-size: 12px; font-weight: 600; color: var(--text-primary); }
.th-model { font-size: 11px; color: var(--ph-purple); margin-left: auto; }
.th-phase { font-size: 11px; color: var(--ph-cyan); font-family: var(--font-mono); }

.terminal-body {
  background: var(--bg-void); border: 1px solid var(--border-base); border-top: none;
  border-radius: 0 0 var(--radius-lg) var(--radius-lg);
  padding: 16px; min-height: 400px; max-height: 600px; overflow-y: auto;
  font-size: 12px; line-height: 1.6;
}
.term-empty { color: var(--text-dim); font-style: italic; display: flex; flex-direction: column; align-items: center; gap: 8px; }
.term-warming { color: var(--ph-cyan); animation: pulse 1.5s infinite; }
.term-warming-hint { font-size: 11px; color: var(--text-dim); }
.term-line { white-space: pre-wrap; word-break: break-all; color: var(--text-secondary); }
.term-line.system { color: var(--ph-cyan); }
.term-line.error { color: var(--ph-red); }
.term-system { color: var(--ph-cyan); }
.term-error { color: var(--ph-red); }
.term-cursor { color: var(--ph-green); animation: blink 1s step-end infinite; }

@keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }
@keyframes blink { 0%, 100% { opacity: 1; } 50% { opacity: 0; } }
@keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
.fade-in { animation: fadeIn 0.15s ease; }

.modal-backdrop {
  position: fixed; inset: 0; background: rgba(0,0,0,0.7); backdrop-filter: blur(4px);
  display: flex; align-items: center; justify-content: center; z-index: 1000; padding: 20px;
}
.modal {
  background: var(--bg-elevated); border: 1px solid var(--border-bright);
  border-radius: var(--radius-lg); padding: 24px; width: 100%; max-width: 400px;
  box-shadow: 0 24px 64px rgba(0,0,0,0.6);
}
.modal-header { margin-bottom: 16px; }
.modal-form { display: flex; flex-direction: column; gap: 14px; }
.modal-actions { display: flex; justify-content: flex-end; gap: 8px; }
</style>
