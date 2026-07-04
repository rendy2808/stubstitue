<template>
  <div class="manualtest-page">
    <div class="manualtest-header">
      <h2 class="page-title">Manual Test</h2>
      <span class="page-subtitle">AI-assisted manual testing for branch changes</span>
    </div>

    <div class="manualtest-tabs">
      <button v-for="tab in pageTabs" :key="tab.id" class="mt-tab" :class="{ active: activePage === tab.id }" @click="activePage = tab.id">
        {{ tab.label }}
        <span v-if="tab.badge" class="mt-tab-badge">{{ tab.badge }}</span>
      </button>
    </div>

    <div class="manualtest-body">

      <div v-if="activePage === 'config'" class="config-layout">
        <div class="config-form">

          <div class="form-section">
            <div class="section-label">Repository</div>
            <div class="form-field">
              <label class="form-label">Repo Path <span class="req">*</span></label>
              <div class="path-input-row">
                <input v-model="form.repoPath" class="input mono" placeholder="/home/user/projects/my-app" @blur="onRepoPathChange" />
                <button class="btn btn-secondary btn-sm" @click="browseFolder">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
                  Browse
                </button>
              </div>
              <span v-if="repoError" class="form-error">{{ repoError }}</span>
              <span v-if="repoValid" class="form-success">Valid git repository</span>
            </div>
          </div>

          <div class="form-section">
            <div class="section-label">Branch Selection</div>
            <div class="form-row">
              <div class="form-field">
                <label class="form-label">Target Branch <span class="req">*</span></label>
                <select v-model="form.branch" class="select mono" :disabled="branchesLoading || !repoValid" @change="onBranchChange">
                  <option value="" disabled>{{ branchesLoading ? 'Loading...' : 'Select branch' }}</option>
                  <optgroup v-if="localBranches.length" label="Local">
                    <option v-for="b in localBranches" :key="'l-'+b.name" :value="b.name">
                      {{ b.name }} {{ b.isCurrent ? '(current)' : '' }}
                    </option>
                  </optgroup>
                  <optgroup v-if="remoteBranches.length" label="Remote">
                    <option v-for="b in remoteBranches" :key="'r-'+b.name" :value="b.name">{{ b.name }}</option>
                  </optgroup>
                </select>
              </div>
              <div class="form-field">
                <label class="form-label">Base Branch</label>
                <select v-model="form.baseBranch" class="select mono" :disabled="branchesLoading || !repoValid">
                  <option value="" disabled>Select base</option>
                  <optgroup v-if="localBranches.length" label="Local">
                    <option v-for="b in localBranches" :key="'bl-'+b.name" :value="b.name">{{ b.name }}</option>
                  </optgroup>
                  <optgroup v-if="remoteBranches.length" label="Remote">
                    <option v-for="b in remoteBranches" :key="'br-'+b.name" :value="b.name">{{ b.name }}</option>
                  </optgroup>
                </select>
              </div>
            </div>

            <div v-if="localChanges.length" class="changes-preview">
              <div class="cp-header">
                <span class="cp-title">Uncommitted Changes</span>
                <span class="cp-count">{{ localChanges.length }} files</span>
              </div>
              <div class="cp-list">
                <div v-for="c in localChanges" :key="c.file" class="cp-item">
                  <span :class="`change-badge change-${c.status}`">{{ c.status }}</span>
                  <span class="cp-file mono">{{ c.file }}</span>
                  <span v-if="c.staged" class="cp-staged">staged</span>
                </div>
              </div>
            </div>
          </div>

          <div class="form-section">
            <div class="section-label">AI Configuration</div>
            <div class="form-field">
              <label class="form-label">Model</label>
              <select v-model="form.aiModel" class="select mono" style="font-size:12px">
                <option value="" disabled>Select a model</option>
                <option v-for="m in availableModels" :key="m" :value="m">{{ m }}</option>
              </select>
              <span v-if="modelsLoading" class="form-hint">Loading models...</span>
            </div>
          </div>

          <div class="form-actions">
            <button class="btn btn-danger" v-if="aiRunning" @click="stopAI">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="6" y="6" width="12" height="12"/></svg>
              Stop
            </button>
            <button v-else class="btn btn-primary" @click="runTest" :disabled="running || !form.repoPath || !form.branch || !form.aiModel">
              <svg v-if="!running" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polygon points="5,3 19,12 5,21"/></svg>
              {{ running ? 'Running...' : 'Run Manual Test' }}
            </button>
          </div>
        </div>

        <div class="config-side">
          <div class="side-card">
            <div class="side-card-title">Test Summary</div>
            <div class="summary-grid">
              <div class="summary-item">
                <span class="si-label">Repo</span>
                <span class="si-value mono" style="font-size:11px">{{ repoName || '—' }}</span>
              </div>
              <div class="summary-item">
                <span class="si-label">Branch</span>
                <span class="si-value mono">{{ form.branch || '—' }}</span>
              </div>
              <div class="summary-item">
                <span class="si-label">Base</span>
                <span class="si-value mono">{{ form.baseBranch || '—' }}</span>
              </div>
              <div class="summary-item">
                <span class="si-label">Model</span>
                <span class="si-value mono" style="font-size:11px">{{ form.aiModel || '—' }}</span>
              </div>
              <div class="summary-item">
                <span class="si-label">Changes</span>
                <span class="si-value">{{ localChanges.length }} uncommitted</span>
              </div>
            </div>
          </div>

          <div v-if="lastTestPlan" class="side-card plan-side">
            <div class="side-card-title" style="color:var(--ph-cyan)">Test Plan</div>
            <div class="plan-mini">
              <div class="pm-row">
                <span class="pm-label">Test Cases</span>
                <span class="pm-val">{{ lastTestPlan.testCases?.length || 0 }}</span>
              </div>
              <div class="pm-row">
                <span class="pm-label">Security</span>
                <span class="pm-val" :style="{ color: (lastTestPlan.securityConcerns?.length || 0) > 0 ? 'var(--ph-red)' : 'var(--ph-green)' }">
                  {{ lastTestPlan.securityConcerns?.length || 0 }} concerns
                </span>
              </div>
              <div class="pm-row">
                <span class="pm-label">Regression</span>
                <span class="pm-val">{{ lastTestPlan.regressionRisks?.length || 0 }} risks</span>
              </div>
              <div class="pm-row">
                <span class="pm-label">Data Seeds</span>
                <span class="pm-val">{{ lastTestPlan.dataRequirements?.length || 0 }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div v-if="activePage === 'terminal'" class="terminal-layout">
        <div class="terminal-header">
          <span class="th-dot" :class="{ active: aiRunning }" />
          <span class="th-title">Manual Test Terminal</span>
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
            <span v-else-if="line.type === 'phase'" class="term-phase">{{ line.text }}</span>
            <span v-else>{{ line.text }}</span>
          </div>
          <div v-if="aiRunning" class="term-cursor">█</div>
        </div>
      </div>

      <div v-if="activePage === 'plan'" class="plan-layout">
        <div v-if="!lastTestPlan" class="empty-state">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>
          <p>No test plan yet</p>
          <span>Run a manual test to generate a test plan</span>
        </div>
        <div v-else class="plan-content">
          <div class="plan-summary">
            <div class="ps-label">Summary</div>
            <div class="ps-text">{{ lastTestPlan.summary }}</div>
          </div>

          <div class="plan-stats">
            <div class="ps-card">
              <div class="psc-val">{{ lastTestPlan.testCases?.length || 0 }}</div>
              <div class="psc-label">Test Cases</div>
            </div>
            <div class="ps-card">
              <div class="psc-val" style="color:var(--ph-red)">{{ lastTestPlan.securityConcerns?.length || 0 }}</div>
              <div class="psc-label">Security Concerns</div>
            </div>
            <div class="ps-card">
              <div class="psc-val" style="color:var(--ph-amber)">{{ lastTestPlan.regressionRisks?.length || 0 }}</div>
              <div class="psc-label">Regression Risks</div>
            </div>
            <div class="ps-card">
              <div class="psc-val" style="color:var(--ph-cyan)">{{ lastTestPlan.dataRequirements?.length || 0 }}</div>
              <div class="psc-label">Data Requirements</div>
            </div>
          </div>

          <div class="tc-list">
            <div v-for="tc in lastTestPlan.testCases" :key="tc.id" class="tc-card">
              <div class="tc-header">
                <span class="tc-id">{{ tc.id }}</span>
                <span :class="`tc-priority priority-${tc.priority}`">{{ tc.priority }}</span>
                <span :class="`tc-category cat-${tc.category}`">{{ tc.category }}</span>
              </div>
              <div class="tc-title">{{ tc.title }}</div>
              <div class="tc-desc">{{ tc.description }}</div>
              <div class="tc-steps">
                <div v-for="(step, i) in tc.steps" :key="i" class="tc-step">{{ i + 1 }}. {{ step }}</div>
              </div>
              <div class="tc-expected">
                <span class="tc-exp-label">Expected:</span> {{ tc.expectedResult }}
              </div>
              <div v-if="tc.curlCommand" class="tc-curl">
                <span class="tc-curl-label">Curl:</span>
                <pre class="tc-curl-code mono">{{ tc.curlCommand }}</pre>
              </div>
              <div v-if="tc.seedData" class="tc-seed">
                <span class="tc-seed-label">Seed Data:</span>
                <pre class="tc-seed-code mono">{{ tc.seedData }}</pre>
              </div>
              <div v-if="tc.files?.length" class="tc-files">
                <span v-for="f in tc.files" :key="f" class="tc-file-tag">{{ f }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div v-if="activePage === 'results'" class="results-layout">
        <div v-if="!lastTestResults" class="empty-state">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
          <p>No results yet</p>
          <span>Run a manual test to see results here</span>
        </div>
        <div v-else class="results-content">
          <div class="result-status-bar" :class="lastTestResults.overallStatus === 'PASS' ? 'pass' : lastTestResults.overallStatus === 'FAIL' ? 'fail' : 'warn'">
            <span class="rsb-icon">{{ lastTestResults.overallStatus === 'PASS' ? '✓' : lastTestResults.overallStatus === 'FAIL' ? '✗' : '⚠' }}</span>
            <span class="rsb-text">{{ lastTestResults.overallStatus || 'N/A' }}</span>
            <span class="rsb-rate">{{ lastTestResults.passed || 0 }}/{{ lastTestResults.totalTests || 0 }} passed</span>
          </div>

          <div class="metrics-grid">
            <div class="metric-card">
              <div class="mc-label">Total Tests</div>
              <div class="mc-value">{{ lastTestResults.totalTests || 0 }}</div>
            </div>
            <div class="metric-card">
              <div class="mc-label">Passed</div>
              <div class="mc-value" style="color:var(--ph-green)">{{ lastTestResults.passed || 0 }}</div>
            </div>
            <div class="metric-card">
              <div class="mc-label">Failed</div>
              <div class="mc-value" :style="{ color: (lastTestResults.failed || 0) > 0 ? 'var(--ph-red)' : 'var(--text-dim)' }">{{ lastTestResults.failed || 0 }}</div>
            </div>
            <div class="metric-card">
              <div class="mc-label">Skipped</div>
              <div class="mc-value">{{ lastTestResults.skipped || 0 }}</div>
            </div>
          </div>

          <div v-if="lastTestResults.results?.length" class="test-results-list">
            <div class="trl-header">Test Case Results</div>
            <div v-for="r in lastTestResults.results" :key="r.id" class="trl-item">
              <span :class="`tr-status tr-${(r.status || '').toLowerCase()}`">{{ r.status }}</span>
              <span class="tr-id">{{ r.id }}</span>
              <span class="tr-title">{{ r.title }}</span>
              <span v-if="r.notes" class="tr-notes">{{ r.notes }}</span>
            </div>
          </div>

          <div v-if="lastTestResults.securityFindings?.length" class="security-section">
            <div class="ss-header">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--ph-red)" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
              Security Findings
            </div>
            <div v-for="(f, i) in lastTestResults.securityFindings" :key="i" class="ss-item">{{ f }}</div>
          </div>

          <div v-if="lastTestResults.queryAnalysis" class="query-section">
            <div class="qs-header">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--ph-cyan)" stroke-width="2"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>
              Query Analysis
            </div>
            <div class="qs-body mono">{{ lastTestResults.queryAnalysis }}</div>
          </div>

          <div v-if="lastTestResults.issuesFound?.length" class="issues-section">
            <div class="is-header">Issues Found</div>
            <div v-for="(issue, i) in lastTestResults.issuesFound" :key="i" class="is-item">{{ issue }}</div>
          </div>

          <div v-if="lastTestResults.recommendations?.length" class="recs-section">
            <div class="rs-header">Recommendations</div>
            <div v-for="(rec, i) in lastTestResults.recommendations" :key="i" class="rs-item">{{ rec }}</div>
          </div>
        </div>
      </div>

      <div v-if="activePage === 'report'" class="report-layout">
        <div v-if="!markdownReport" class="empty-state">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14,2 14,8 20,8"/></svg>
          <p>No report generated yet</p>
          <span>Complete a manual test to generate a markdown report</span>
        </div>
        <div v-else class="report-content">
          <div class="report-actions">
            <button class="btn btn-secondary btn-sm" @click="copyReport">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
              {{ reportCopied ? 'Copied!' : 'Copy' }}
            </button>
            <button class="btn btn-secondary btn-sm" @click="downloadReport">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7,10 12,15 17,10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
              Download .md
            </button>
          </div>
          <pre class="report-body mono">{{ markdownReport }}</pre>
        </div>
      </div>

      <div v-if="activePage === 'history'" class="history-layout">
        <div v-if="historyList.length === 0" class="empty-state">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="10"/><polyline points="12,6 12,12 16,14"/></svg>
          <p>No test history</p>
          <span>Completed manual tests will appear here</span>
        </div>
        <div v-else class="history-list">
          <div v-for="h in historyList" :key="h._id" class="history-card" @click="loadHistoryItem(h)">
            <div class="hc-top">
              <span :class="`hc-status hc-${h.status}`">{{ h.status }}</span>
              <span class="hc-date">{{ formatDate(h.createdAt) }}</span>
            </div>
            <div class="hc-branch">
              <span class="hc-branch-label">Branch:</span>
              <span class="hc-branch-val mono">{{ h.branch }}</span>
              <span class="hc-base-label">Base:</span>
              <span class="hc-base-val mono">{{ h.baseBranch }}</span>
            </div>
            <div class="hc-repo mono">{{ h.repoPath }}</div>
            <div v-if="h.testResults" class="hc-results">
              <span :class="h.testResults.overallStatus === 'PASS' ? 'rm-pass' : h.testResults.overallStatus === 'FAIL' ? 'rm-fail' : 'rm-warn'">
                {{ h.testResults.overallStatus }}
              </span>
              <span class="hc-rc">{{ h.testResults.passed || 0 }}/{{ h.testResults.totalTests || 0 }} passed</span>
            </div>
            <div class="hc-actions">
              <button class="btn btn-danger btn-xs" @click.stop="deleteHistory(h._id)">Delete</button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <Teleport to="body">
      <div v-if="showFolderBrowser" class="modal-backdrop" @click.self="showFolderBrowser = false">
        <div class="modal modal-wide fade-in">
          <div class="modal-header">
            <span style="font-size:14px;font-weight:600">Select Repository</span>
            <button class="btn btn-ghost btn-xs" @click="showFolderBrowser = false">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
          </div>
          <div class="fb-path-bar">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
            <span class="fb-path-text mono">{{ fbCurrentPath }}</span>
            <span v-if="fbIsGitRepo" class="fb-git-badge">git repo</span>
          </div>
          <div class="fb-dir-list" ref="fbDirListEl">
            <div v-if="fbLoading" class="fb-loading">Loading...</div>
            <div v-else-if="fbDirs.length === 0" class="fb-empty">No subdirectories found</div>
            <div
              v-for="d in fbDirs"
              :key="d.path"
              class="fb-dir-item"
              :class="{ selected: fbSelectedPath === d.path }"
              @click="fbSelectedPath = d.path"
              @dblclick="navigateToDir(d.path)"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
              <span class="fb-dir-name">{{ d.name }}</span>
              <svg class="fb-dir-arrow" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9,18 15,12 9,6"/></svg>
            </div>
          </div>
          <div class="fb-path-input-row">
            <label class="form-label" style="margin:0;white-space:nowrap">Path:</label>
            <input v-model="fbSelectedPath" class="input mono" placeholder="Select or type a path" />
          </div>
          <div class="modal-actions">
            <button v-if="fbParentPath" class="btn btn-secondary btn-sm" @click="navigateToDir(fbParentPath)">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15,18 9,12 15,6"/></svg>
              Up
            </button>
            <div style="flex:1" />
            <button class="btn btn-secondary" @click="showFolderBrowser = false">Cancel</button>
            <button class="btn btn-primary" @click="confirmFolder" :disabled="!fbSelectedPath">Select</button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
const activePage = ref('config')
const running = ref(false)
const aiRunning = ref(false)
const aiPhase = ref('')
const repoError = ref('')
const repoValid = ref(false)
const branchesLoading = ref(false)
const modelsLoading = ref(false)

const form = reactive({
  repoPath: '',
  branch: '',
  baseBranch: 'main',
  aiModel: '',
})

const localBranches = ref<any[]>([])
const remoteBranches = ref<any[]>([])
const localChanges = ref<any[]>([])
const availableModels = ref<string[]>([])
const terminalLines = ref<{ text: string; type: string }[]>([])
const terminalEl = ref<HTMLElement | null>(null)

const lastTestPlan = ref<any>(null)
const lastTestResults = ref<any>(null)
const markdownReport = ref('')
const reportCopied = ref(false)
const historyList = ref<any[]>([])
const currentTestId = ref('')

const showFolderBrowser = ref(false)
const fbCurrentPath = ref('')
const fbParentPath = ref('')
const fbDirs = ref<{ name: string; path: string }[]>([])
const fbSelectedPath = ref('')
const fbIsGitRepo = ref(false)
const fbLoading = ref(false)
const fbDirListEl = ref<HTMLElement | null>(null)

const pageTabs = computed(() => {
  const tabs = [
    { id: 'config', label: 'Config' },
    { id: 'terminal', label: 'Terminal' },
    { id: 'plan', label: 'Test Plan' },
    { id: 'results', label: 'Results' },
    { id: 'report', label: 'Report' },
    { id: 'history', label: 'History', badge: historyList.value.length || undefined },
  ]
  return tabs
})

const repoName = computed(() => {
  if (!form.repoPath) return ''
  const parts = form.repoPath.replace(/\/+$/, '').split('/')
  return parts[parts.length - 1] || ''
})

async function onRepoPathChange() {
  repoError.value = ''
  repoValid.value = false
  localBranches.value = []
  remoteBranches.value = []
  localChanges.value = []
  form.branch = ''

  if (!form.repoPath) return

  try {
    const res = await $fetch('/api/manualtest/branches', { query: { repoPath: form.repoPath } })
    const branches = (res as any).branches || []
    localBranches.value = branches.filter((b: any) => !b.isRemote)
    remoteBranches.value = branches.filter((b: any) => b.isRemote)

    const current = localBranches.value.find((b: any) => b.isCurrent)
    if (current && !form.branch) {
      form.branch = current.name
    }

    repoValid.value = true
    repoError.value = ''

    const changesRes = await $fetch('/api/manualtest/changes', { query: { repoPath: form.repoPath } })
    localChanges.value = (changesRes as any).changes || []
  } catch (err: any) {
    repoError.value = err?.data?.message || err.message || 'Invalid repository path'
    repoValid.value = false
  }
}

function onBranchChange() {
  // re-fetch changes when branch changes if needed
}

function browseFolder() {
  showFolderBrowser.value = true
  fbSelectedPath.value = form.repoPath || ''
  navigateToDir(fbSelectedPath.value || '')
}

async function navigateToDir(dirPath: string) {
  fbLoading.value = true
  fbSelectedPath.value = dirPath
  try {
    const res = await $fetch('/api/manualtest/browse', { query: { dir: dirPath || undefined } })
    const data = res as any
    fbCurrentPath.value = data.currentPath
    fbDirs.value = data.dirs || []
    fbIsGitRepo.value = data.isGitRepo || false
    const parts = fbCurrentPath.value.split('/')
    parts.pop()
    fbParentPath.value = parts.join('/') || '/'
  } catch (err: any) {
    fbDirs.value = []
    fbIsGitRepo.value = false
  }
  fbLoading.value = false
}

function confirmFolder() {
  if (!fbSelectedPath.value) return
  form.repoPath = fbSelectedPath.value
  showFolderBrowser.value = false
  onRepoPathChange()
}

async function loadModels() {
  modelsLoading.value = true
  try {
    const res = await $fetch('/api/manualtest/models')
    availableModels.value = (res as any).models || []
    if (availableModels.value.length && !form.aiModel) {
      form.aiModel = availableModels.value[0] || ''
    }
  } catch {}
  modelsLoading.value = false
}

async function runTest() {
  if (!form.repoPath || !form.branch || !form.aiModel) return
  running.value = true
  lastTestPlan.value = null
  lastTestResults.value = null
  markdownReport.value = ''
  terminalLines.value = []
  activePage.value = 'terminal'
  aiRunning.value = true
  aiPhase.value = 'Initializing...'

  addTerminalLine('system', `Starting manual test for branch: ${form.branch}`)
  addTerminalLine('system', `Repository: ${form.repoPath}`)
  addTerminalLine('system', `Model: ${form.aiModel}`)
  addTerminalLine('system', '---')

  try {
    const res = await fetch('/api/manualtest/ai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        repoPath: form.repoPath,
        branch: form.branch,
        baseBranch: form.baseBranch,
        aiModel: form.aiModel,
      }),
    })

    if (!res.ok) {
      const errorText = await res.text()
      let errorMsg = `HTTP ${res.status}`
      try {
        const errorJson = JSON.parse(errorText)
        errorMsg = errorJson.message || errorJson.error || errorMsg
      } catch {
        errorMsg = errorText || errorMsg
      }
      addTerminalLine('error', `Error: ${errorMsg}`)
      running.value = false
      aiRunning.value = false
      aiPhase.value = ''
      return
    }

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
              handleEvent(data)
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
  running.value = false
  await loadHistory()
}

function handleEvent(data: any) {
  switch (data.type) {
    case 'start':
      currentTestId.value = data.testId
      break
    case 'phase':
      aiPhase.value = data.text
      addTerminalLine('phase', `[${data.phase}] ${data.text}`)
      break
    case 'output':
      addTerminalLine('output', data.text)
      break
    case 'log':
      addTerminalLine('log', data.text)
      break
    case 'plan':
      lastTestPlan.value = data.data
      addTerminalLine('system', `Test plan generated: ${data.data.testCases?.length || 0} test cases`)
      break
    case 'results':
      lastTestResults.value = data.data
      addTerminalLine('system', `Tests complete: ${data.data.overallStatus} (${data.data.passed}/${data.data.totalTests} passed)`)
      break
    case 'markdown':
      markdownReport.value = data.text
      addTerminalLine('system', 'Markdown report generated')
      break
    case 'done':
      addTerminalLine('system', '--- Complete ---')
      if (data.testId) currentTestId.value = data.testId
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
    await $fetch('/api/manualtest/kill', { method: 'POST', body: { sessionId: 'current' } })
  } catch {}
  aiRunning.value = false
  aiPhase.value = ''
  addTerminalLine('system', 'Process terminated by user.')
}

function copyReport() {
  navigator.clipboard.writeText(markdownReport.value)
  reportCopied.value = true
  setTimeout(() => { reportCopied.value = false }, 2000)
}

function downloadReport() {
  const blob = new Blob([markdownReport.value], { type: 'text/markdown' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `manual-test-${form.branch}-${Date.now()}.md`
  a.click()
  URL.revokeObjectURL(url)
}

async function loadHistory() {
  try {
    historyList.value = await $fetch('/api/manualtest')
  } catch {}
}

function loadHistoryItem(h: any) {
  if (h.testPlan) lastTestPlan.value = h.testPlan
  if (h.testResults) lastTestResults.value = h.testResults
  if (h.markdownScript) markdownReport.value = h.markdownScript
  form.repoPath = h.repoPath
  form.branch = h.branch
  form.baseBranch = h.baseBranch || 'main'
  form.aiModel = h.aiModel || ''
  activePage.value = 'results'
}

async function deleteHistory(id: string) {
  try {
    await $fetch(`/api/manualtest/${id}`, { method: 'DELETE' })
    historyList.value = historyList.value.filter(h => h._id !== id)
  } catch {}
}

function formatDate(d: string) {
  if (!d) return ''
  const date = new Date(d)
  return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

onMounted(() => {
  loadModels()
  loadHistory()
})
</script>

<style scoped>
.manualtest-page { padding: 24px; max-width: 1200px; margin: 0 auto; }

.manualtest-header { margin-bottom: 20px; }
.page-title { font-size: 18px; font-weight: 700; color: var(--text-primary); }
.page-subtitle { font-size: 13px; color: var(--text-secondary); margin-top: 4px; }

.manualtest-tabs {
  display: flex; gap: 0; border-bottom: 1px solid var(--border-dim); margin-bottom: 20px;
}
.mt-tab {
  display: flex; align-items: center; gap: 6px;
  padding: 9px 16px; background: none; border: none; cursor: pointer;
  font-family: var(--font-mono); font-size: 11px; font-weight: 600;
  color: var(--text-dim); border-bottom: 2px solid transparent;
  margin-bottom: -1px; transition: all 0.12s; text-transform: uppercase; letter-spacing: 0.05em;
}
.mt-tab:hover { color: var(--text-secondary); }
.mt-tab.active { color: var(--ph-green); border-bottom-color: var(--ph-green); }
.mt-tab-badge {
  font-size: 9px; background: var(--bg-elevated); color: var(--text-dim);
  padding: 1px 5px; border-radius: 10px;
}

.manualtest-body { min-height: 400px; }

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

.form-field { display: flex; flex-direction: column; gap: 5px; flex: 1; }
.form-row { display: flex; gap: 10px; align-items: flex-end; }

.form-label {
  font-size: 10px; font-weight: 600; letter-spacing: 0.08em;
  color: var(--text-secondary); text-transform: uppercase; font-family: var(--font-mono);
}
.form-hint { font-weight: 400; color: var(--text-dim); text-transform: none; letter-spacing: 0; }
.form-error { font-size: 11px; color: var(--ph-red); }
.form-success { font-size: 11px; color: var(--ph-green); }
.req { color: var(--ph-red); }

.path-input-row { display: flex; gap: 8px; align-items: center; }

.btn-sm { padding: 5px 10px; font-size: 11px; }
.btn-xs { padding: 3px 8px; font-size: 10px; }

.changes-preview {
  background: var(--bg-surface); border: 1px solid var(--border-base);
  border-radius: var(--radius-md); overflow: hidden;
}
.cp-header {
  display: flex; align-items: center; justify-content: space-between;
  padding: 8px 12px; border-bottom: 1px solid var(--border-dim);
}
.cp-title { font-size: 11px; font-weight: 600; color: var(--text-secondary); font-family: var(--font-mono); }
.cp-count { font-size: 10px; color: var(--text-dim); font-family: var(--font-mono); }
.cp-list { max-height: 200px; overflow-y: auto; padding: 4px 0; }
.cp-item {
  display: flex; align-items: center; gap: 8px; padding: 4px 12px;
  font-size: 12px; color: var(--text-secondary);
}
.cp-file { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 11px; }
.cp-staged { font-size: 9px; color: var(--ph-cyan); font-family: var(--font-mono); text-transform: uppercase; }

.change-badge {
  font-family: var(--font-mono); font-size: 9px; font-weight: 700;
  padding: 1px 5px; border-radius: var(--radius-sm); width: 20px; text-align: center;
}
.change-M { color: var(--ph-amber); background: rgba(255,184,0,0.1); }
.change-A { color: var(--ph-green); background: rgba(0,255,135,0.1); }
.change-D { color: var(--ph-red); background: rgba(255,68,102,0.1); }
.change-R { color: var(--ph-purple); background: rgba(179,102,255,0.1); }

.form-actions { display: flex; justify-content: flex-end; gap: 8px; padding-top: 8px; }

.side-card {
  background: var(--bg-surface); border: 1px solid var(--border-base);
  border-radius: var(--radius-lg); padding: 14px;
}
.side-card-title {
  font-family: var(--font-mono); font-size: 10px; font-weight: 700;
  color: var(--text-dim); text-transform: uppercase; letter-spacing: 0.1em; margin-bottom: 12px;
}
.plan-side { border-color: rgba(0,212,255,0.2); }

.summary-grid { display: flex; flex-direction: column; gap: 8px; }
.summary-item { display: flex; justify-content: space-between; align-items: center; }
.si-label { font-size: 10px; color: var(--text-dim); font-family: var(--font-mono); text-transform: uppercase; letter-spacing: 0.05em; }
.si-value { font-size: 12px; color: var(--text-primary); font-family: var(--font-mono); }

.plan-mini { display: flex; flex-direction: column; gap: 6px; }
.pm-row { display: flex; justify-content: space-between; align-items: center; }
.pm-label { font-size: 11px; color: var(--text-dim); }
.pm-val { font-size: 12px; color: var(--text-primary); font-family: var(--font-mono); }

.empty-state {
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  gap: 8px; padding: 60px 20px; color: var(--text-dim);
  border: 1px dashed var(--border-dim); border-radius: var(--radius-lg);
}
.empty-state p { font-size: 14px; font-weight: 600; color: var(--text-secondary); margin: 0; }
.empty-state span { font-size: 12px; }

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
.term-line.phase { color: var(--ph-amber); font-weight: 600; }
.term-system { color: var(--ph-cyan); }
.term-error { color: var(--ph-red); }
.term-phase { color: var(--ph-amber); font-weight: 600; }
.term-cursor { color: var(--ph-green); animation: blink 1s step-end infinite; }

.plan-content { display: flex; flex-direction: column; gap: 20px; max-width: 900px; }
.plan-summary {
  background: var(--bg-surface); border: 1px solid var(--border-base);
  border-radius: var(--radius-lg); padding: 16px;
}
.ps-label { font-size: 10px; font-weight: 700; color: var(--text-dim); font-family: var(--font-mono); text-transform: uppercase; letter-spacing: 0.1em; margin-bottom: 8px; }
.ps-text { font-size: 13px; color: var(--text-secondary); line-height: 1.6; }

.plan-stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; }
.ps-card {
  background: var(--bg-surface); border: 1px solid var(--border-base);
  border-radius: var(--radius-lg); padding: 14px; text-align: center;
}
.psc-val { font-size: 24px; font-weight: 700; color: var(--text-primary); font-family: var(--font-mono); }
.psc-label { font-size: 10px; color: var(--text-dim); font-family: var(--font-mono); text-transform: uppercase; letter-spacing: 0.05em; margin-top: 4px; }

.tc-list { display: flex; flex-direction: column; gap: 12px; }
.tc-card {
  background: var(--bg-surface); border: 1px solid var(--border-base);
  border-radius: var(--radius-lg); padding: 16px;
}
.tc-header { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; }
.tc-id { font-family: var(--font-mono); font-size: 11px; font-weight: 700; color: var(--ph-cyan); }
.tc-priority {
  font-family: var(--font-mono); font-size: 9px; font-weight: 700;
  padding: 2px 6px; border-radius: var(--radius-sm); text-transform: uppercase;
}
.priority-critical { color: var(--ph-red); background: rgba(255,68,102,0.1); }
.priority-high { color: var(--ph-amber); background: rgba(255,184,0,0.1); }
.priority-medium { color: var(--ph-cyan); background: rgba(0,212,255,0.1); }
.priority-low { color: var(--text-dim); background: var(--bg-elevated); }
.tc-category {
  font-family: var(--font-mono); font-size: 9px; font-weight: 600;
  padding: 2px 6px; border-radius: var(--radius-sm); text-transform: uppercase;
}
.cat-functional { color: var(--ph-green); background: rgba(0,255,135,0.08); }
.cat-regression { color: var(--ph-amber); background: rgba(255,184,0,0.08); }
.cat-security { color: var(--ph-red); background: rgba(255,68,102,0.08); }
.cat-performance { color: var(--ph-cyan); background: rgba(0,212,255,0.08); }
.cat-data { color: var(--ph-purple); background: rgba(179,102,255,0.08); }

.tc-title { font-size: 14px; font-weight: 600; color: var(--text-primary); margin-bottom: 6px; }
.tc-desc { font-size: 12px; color: var(--text-secondary); margin-bottom: 10px; line-height: 1.5; }
.tc-steps { display: flex; flex-direction: column; gap: 4px; margin-bottom: 10px; }
.tc-step { font-size: 12px; color: var(--text-secondary); font-family: var(--font-mono); padding-left: 8px; }
.tc-expected { font-size: 12px; color: var(--ph-green); margin-bottom: 8px; }
.tc-exp-label { font-weight: 600; color: var(--text-dim); }
.tc-curl, .tc-seed { margin-bottom: 8px; }
.tc-curl-label, .tc-seed-label { font-size: 10px; font-weight: 600; color: var(--text-dim); font-family: var(--font-mono); text-transform: uppercase; }
.tc-curl-code, .tc-seed-code {
  background: var(--bg-void); border: 1px solid var(--border-dim);
  border-radius: var(--radius-md); padding: 8px 12px; margin-top: 4px;
  font-size: 11px; color: var(--text-secondary); overflow-x: auto; white-space: pre-wrap;
}
.tc-files { display: flex; gap: 6px; flex-wrap: wrap; }
.tc-file-tag {
  font-size: 10px; font-family: var(--font-mono); color: var(--text-dim);
  background: var(--bg-elevated); padding: 2px 6px; border-radius: var(--radius-sm);
}

.results-content { display: flex; flex-direction: column; gap: 20px; max-width: 900px; }

.result-status-bar {
  display: flex; align-items: center; gap: 12px; padding: 16px 20px;
  border-radius: var(--radius-lg); border: 1px solid;
}
.result-status-bar.pass { background: var(--ph-green-glow); border-color: var(--ph-green-dim); }
.result-status-bar.fail { background: var(--ph-red-glow); border-color: rgba(255,68,102,0.3); }
.result-status-bar.warn { background: var(--ph-amber-glow); border-color: rgba(255,184,0,0.3); }
.rsb-icon { font-size: 20px; font-weight: 700; }
.rsb-text { font-size: 16px; font-weight: 700; font-family: var(--font-mono); }
.pass .rsb-icon, .pass .rsb-text { color: var(--ph-green); }
.fail .rsb-icon, .fail .rsb-text { color: var(--ph-red); }
.warn .rsb-icon, .warn .rsb-text { color: var(--ph-amber); }
.rsb-rate { font-size: 13px; color: var(--text-secondary); margin-left: auto; font-family: var(--font-mono); }

.metrics-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; }
.metric-card {
  background: var(--bg-surface); border: 1px solid var(--border-base);
  border-radius: var(--radius-lg); padding: 14px;
}
.mc-label { font-size: 10px; color: var(--text-dim); font-family: var(--font-mono); text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 6px; }
.mc-value { font-size: 22px; font-weight: 700; color: var(--text-primary); font-family: var(--font-mono); }

.test-results-list {
  background: var(--bg-surface); border: 1px solid var(--border-base);
  border-radius: var(--radius-lg); overflow: hidden;
}
.trl-header {
  padding: 10px 16px; font-family: var(--font-mono); font-size: 11px; font-weight: 700;
  color: var(--text-dim); text-transform: uppercase; letter-spacing: 0.08em;
  border-bottom: 1px solid var(--border-dim);
}
.trl-item {
  display: flex; align-items: center; gap: 10px; padding: 8px 16px;
  border-bottom: 1px solid var(--border-dim); font-size: 12px;
}
.trl-item:last-child { border-bottom: none; }
.tr-status {
  font-family: var(--font-mono); font-size: 9px; font-weight: 700;
  padding: 2px 6px; border-radius: var(--radius-sm); text-transform: uppercase; min-width: 40px; text-align: center;
}
.tr-pass { color: var(--ph-green); background: rgba(0,255,135,0.1); }
.tr-fail { color: var(--ph-red); background: rgba(255,68,102,0.1); }
.tr-skip { color: var(--text-dim); background: var(--bg-elevated); }
.tr-id { font-family: var(--font-mono); font-size: 11px; color: var(--ph-cyan); min-width: 55px; }
.tr-title { flex: 1; color: var(--text-secondary); }
.tr-notes { font-size: 11px; color: var(--text-dim); font-style: italic; max-width: 200px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.security-section, .query-section, .issues-section, .recs-section {
  background: var(--bg-surface); border: 1px solid var(--border-base);
  border-radius: var(--radius-lg); overflow: hidden;
}
.security-section { border-color: rgba(255,68,102,0.2); }
.query-section { border-color: rgba(0,212,255,0.2); }

.ss-header, .qs-header, .is-header, .rs-header {
  display: flex; align-items: center; gap: 8px; padding: 12px 16px;
  font-family: var(--font-mono); font-size: 11px; font-weight: 700;
  text-transform: uppercase; letter-spacing: 0.08em;
  border-bottom: 1px solid var(--border-dim);
}
.ss-header { color: var(--ph-red); }
.qs-header { color: var(--ph-cyan); }
.is-header { color: var(--ph-amber); }
.rs-header { color: var(--ph-green); }

.ss-item, .is-item, .rs-item {
  padding: 8px 16px; font-size: 12px; color: var(--text-secondary);
  border-bottom: 1px solid var(--border-dim); line-height: 1.5;
}
.ss-item:last-child, .is-item:last-child, .rs-item:last-child { border-bottom: none; }
.ss-item::before { content: '⚠ '; color: var(--ph-red); }
.is-item::before { content: '🐛 '; }
.rs-item::before { content: '💡 '; }

.qs-body { padding: 16px; font-size: 12px; color: var(--text-secondary); line-height: 1.7; white-space: pre-wrap; }

.report-content { display: flex; flex-direction: column; gap: 12px; }
.report-actions { display: flex; gap: 8px; }
.report-body {
  background: var(--bg-surface); border: 1px solid var(--border-base);
  border-radius: var(--radius-lg); padding: 20px;
  font-size: 12px; color: var(--text-secondary); line-height: 1.7;
  white-space: pre-wrap; max-height: 700px; overflow-y: auto;
}

.history-list { display: flex; flex-direction: column; gap: 10px; max-width: 800px; }
.history-card {
  background: var(--bg-surface); border: 1px solid var(--border-base);
  border-radius: var(--radius-lg); padding: 14px; cursor: pointer; transition: all 0.12s;
}
.history-card:hover { border-color: var(--ph-green-dim); background: var(--bg-hover); }
.hc-top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px; }
.hc-status {
  font-family: var(--font-mono); font-size: 10px; font-weight: 700;
  padding: 2px 8px; border-radius: var(--radius-sm); text-transform: uppercase;
}
.hc-planning { color: var(--ph-amber); background: rgba(255,184,0,0.1); }
.hc-running { color: var(--ph-cyan); background: rgba(0,212,255,0.1); }
.hc-completed { color: var(--ph-green); background: rgba(0,255,135,0.1); }
.hc-failed { color: var(--ph-red); background: rgba(255,68,102,0.1); }
.hc-date { font-size: 11px; color: var(--text-dim); font-family: var(--font-mono); }
.hc-branch { display: flex; align-items: center; gap: 6px; margin-bottom: 4px; font-size: 12px; }
.hc-branch-label, .hc-base-label { color: var(--text-dim); font-size: 10px; }
.hc-branch-val { color: var(--ph-cyan); font-size: 12px; }
.hc-base-val { color: var(--text-secondary); font-size: 12px; }
.hc-repo { font-size: 11px; color: var(--text-dim); margin-bottom: 6px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.hc-results { display: flex; align-items: center; gap: 8px; padding-top: 6px; border-top: 1px solid var(--border-dim); }
.hc-rc { font-size: 11px; color: var(--text-dim); font-family: var(--font-mono); }
.hc-actions { display: flex; justify-content: flex-end; margin-top: 6px; }

.rm-pass { color: var(--ph-green); font-weight: 700; font-family: var(--font-mono); font-size: 12px; }
.rm-fail { color: var(--ph-red); font-weight: 700; font-family: var(--font-mono); font-size: 12px; }
.rm-warn { color: var(--ph-amber); font-weight: 700; font-family: var(--font-mono); font-size: 12px; }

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
.modal-wide { max-width: 560px; }
.modal-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; }
.modal-actions { display: flex; align-items: center; gap: 8px; margin-top: 16px; }

.fb-path-bar {
  display: flex; align-items: center; gap: 8px; padding: 10px 12px;
  background: var(--bg-void); border: 1px solid var(--border-base);
  border-radius: var(--radius-md); margin-bottom: 12px;
}
.fb-path-text { flex: 1; font-size: 12px; color: var(--text-primary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.fb-git-badge {
  font-size: 9px; font-weight: 700; font-family: var(--font-mono);
  color: var(--ph-green); background: rgba(0,255,135,0.1);
  padding: 2px 6px; border-radius: var(--radius-sm); text-transform: uppercase;
}

.fb-dir-list {
  background: var(--bg-surface); border: 1px solid var(--border-base);
  border-radius: var(--radius-md); max-height: 320px; overflow-y: auto;
  margin-bottom: 12px; min-height: 120px;
}
.fb-loading, .fb-empty {
  display: flex; align-items: center; justify-content: center;
  padding: 32px; color: var(--text-dim); font-size: 12px; font-family: var(--font-mono);
}
.fb-dir-item {
  display: flex; align-items: center; gap: 8px; padding: 8px 12px;
  cursor: pointer; transition: all 0.1s; border-bottom: 1px solid var(--border-dim);
  color: var(--text-secondary); font-size: 13px;
}
.fb-dir-item:last-child { border-bottom: none; }
.fb-dir-item:hover { background: var(--bg-hover); color: var(--text-primary); }
.fb-dir-item.selected { background: var(--ph-green-glow); color: var(--ph-green); }
.fb-dir-item svg { flex-shrink: 0; color: var(--text-dim); }
.fb-dir-item.selected svg { color: var(--ph-green); }
.fb-dir-name { flex: 1; font-family: var(--font-mono); font-size: 12px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.fb-dir-arrow { opacity: 0; transition: opacity 0.1s; }
.fb-dir-item:hover .fb-dir-arrow { opacity: 1; }

.fb-path-input-row { display: flex; align-items: center; gap: 8px; }
.fb-path-input-row .input { flex: 1; }
</style>
