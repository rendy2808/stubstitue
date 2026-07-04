<template>
  <div class="route-editor">
    <!-- Editor header -->
    <div class="editor-header">
      <div class="eh-route">
        <span :class="`method-badge badge-${localRoute.method}`" class="eh-method">{{ localRoute.method }}</span>
        <span class="eh-path mono">{{ localRoute.path }}</span>
        <span class="eh-name">{{ localRoute.name }}</span>
      </div>
      <div class="eh-actions">
        <button
          class="btn btn-ghost btn-xs"
          :class="{ 'active-toggle': localRoute.isActive }"
          @click="toggleActive"
          :title="localRoute.isActive ? 'Disable route' : 'Enable route'"
        >
          <div class="toggle-dot" :class="{ on: localRoute.isActive }" />
          {{ localRoute.isActive ? 'Active' : 'Inactive' }}
        </button>

        <button class="btn btn-ghost btn-xs" @click="copyMockUrl">
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
          {{ urlCopied ? 'Copied!' : 'Copy URL' }}
        </button>

        <button class="btn btn-danger btn-xs" @click="showDeleteConfirm = true">
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3,6 5,6 21,6"/><path d="M19,6l-1,14a2,2,0,0,1-2,2H8a2,2,0,0,1-2-2L5,6"/></svg>
          Delete
        </button>

        <button class="btn btn-primary btn-xs" @click="saveRoute" :disabled="saving">
          <svg v-if="!saving" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20,6 9,17 4,12"/></svg>
          {{ saving ? 'Saving…' : 'Save' }}
        </button>
      </div>
    </div>

    <!-- Tabs -->
    <div class="editor-tabs">
      <button
        v-for="tab in tabs"
        :key="tab.id"
        class="editor-tab"
        :class="{ active: activeTab === tab.id }"
        @click="activeTab = tab.id"
      >
        {{ tab.label }}
        <span v-if="tab.count !== undefined && tab.count > 0" class="tab-count">{{ tab.count }}</span>
      </button>
    </div>

    <!-- Tab content -->
    <div class="editor-body">

      <!-- GENERAL tab -->
      <div v-if="activeTab === 'general'" class="tab-pane fade-in">
        <div class="field-grid">
          <div class="form-field">
            <label class="form-label">Route Name</label>
            <input v-model="localRoute.name" class="input" placeholder="Route display name" />
          </div>
          <div class="form-field">
            <label class="form-label">Description</label>
            <input v-model="localRoute.description" class="input" placeholder="What this route mocks" />
          </div>

          <div class="form-row">
            <div class="form-field" style="flex:0 0 140px">
              <label class="form-label">Method</label>
              <select v-model="localRoute.method" class="select">
                <option v-for="m in httpMethods" :key="m">{{ m }}</option>
              </select>
            </div>
            <div class="form-field">
              <label class="form-label">Path</label>
              <input v-model="localRoute.path" class="input mono" placeholder="/users/:id" />
            </div>
          </div>

          <div class="form-field">
            <label class="form-label" style="display:flex;align-items:center;gap:8px">
              <span>Accepts File Uploads</span>
              <input type="checkbox" v-model="localRoute.acceptsFiles" class="toggle-cb" />
              <span class="toggle-hint">Files are received but not stored</span>
            </label>
          </div>
        </div>

        <div class="section-divider">
          <span>Body Schema</span>
          <span class="section-hint">Optional JSON Schema for request body documentation</span>
        </div>
        <div class="code-editor-wrap">
          <textarea
            v-model="localRoute.bodySchema"
            class="textarea code-textarea mono"
            rows="10"
            placeholder='{\n  "type": "object",\n  "properties": {\n    "name": { "type": "string" }\n  }\n}'
          />
        </div>
      </div>

      <!-- PARAMS tab -->
      <div v-if="activeTab === 'params'" class="tab-pane fade-in">
        <div class="kv-section">
          <div class="kv-header">
            <span class="kv-title">Query Parameters</span>
            <button class="btn btn-secondary btn-xs" @click="addParam">
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              Add Param
            </button>
          </div>

          <div v-if="localRoute.queryParams?.length === 0" class="kv-empty">No query params defined</div>

          <div v-else class="kv-list">
            <div class="kv-row-header">
              <span class="kv-col-enable" />
              <span class="kv-col-key">Key</span>
              <span class="kv-col-value">Default Value</span>
              <span class="kv-col-desc">Description</span>
              <span class="kv-col-req">Req</span>
              <span class="kv-col-action" />
            </div>
            <div v-for="(param, i) in localRoute.queryParams" :key="i" class="kv-row">
              <input type="checkbox" v-model="param.enabled" class="kv-enable" />
              <input v-model="param.key" class="input kv-input mono" placeholder="page" />
              <input v-model="param.value" class="input kv-input mono" placeholder="1" />
              <input v-model="param.description" class="input kv-input" placeholder="Page number" />
              <input type="checkbox" v-model="param.required" class="kv-enable" />
              <button class="kv-delete" @click="removeParam(Number(i))">
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- HEADERS tab -->
      <div v-if="activeTab === 'headers'" class="tab-pane fade-in">
        <div class="kv-section">
          <div class="kv-header">
            <span class="kv-title">Request Headers</span>
            <button class="btn btn-secondary btn-xs" @click="addHeader">
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              Add Header
            </button>
          </div>

          <div v-if="localRoute.requestHeaders?.length === 0" class="kv-empty">No request headers defined</div>

          <div v-else class="kv-list">
            <div class="kv-row-header">
              <span class="kv-col-enable" />
              <span class="kv-col-key">Header</span>
              <span class="kv-col-value">Value</span>
              <span class="kv-col-action" />
            </div>
            <div v-for="(header, i) in localRoute.requestHeaders" :key="i" class="kv-row">
              <input type="checkbox" v-model="header.enabled" class="kv-enable" />
              <input v-model="header.key" class="input kv-input mono" placeholder="Authorization" />
              <input v-model="header.value" class="input kv-input mono" placeholder="Bearer token" />
              <button class="kv-delete" @click="removeHeader(Number(i))">
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- RESPONSES tab -->
      <div v-if="activeTab === 'responses'" class="tab-pane fade-in">
        <div class="responses-layout">
          <!-- Response list -->
          <div class="responses-sidebar">
            <div class="rs-header">
              <span class="rs-title">Scenarios</span>
              <button class="btn btn-secondary btn-xs" @click="addResponse">
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              </button>
            </div>
            <div v-for="(resp, i) in localRoute.responses" :key="i" class="rs-item" :class="{ active: selectedResponse === Number(i) }" @click="selectedResponse = Number(i)">
              <div class="rs-item-top">
                <span :class="statusClass(resp.statusCode)" class="rs-status mono">{{ resp.statusCode }}</span>
                <span v-if="isActiveResponse(resp)" class="rs-active-dot" title="Currently serving this response" />
              </div>
              <div class="rs-label">{{ resp.label || 'Response ' + (Number(i)+1) }}</div>
              <button v-if="localRoute.responses.length > 1" class="rs-delete" @click.stop="removeResponse(Number(i))">
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
          </div>

          <!-- Response editor -->
          <div class="response-editor" v-if="currentResponse">
            <div class="re-row">
              <div class="form-field" style="flex:0 0 100px">
                <label class="form-label">Status</label>
                <input v-model.number="currentResponse.statusCode" type="number" class="input mono" min="100" max="599" />
              </div>
              <div class="form-field" style="flex:0 0 180px">
                <label class="form-label">Content-Type</label>
                <select v-model="currentResponse.contentType" class="select mono" style="font-size:11px">
                  <option value="application/json">application/json</option>
                  <option value="text/plain">text/plain</option>
                  <option value="text/html">text/html</option>
                  <option value="application/xml">application/xml</option>
                  <option value="text/csv">text/csv</option>
                </select>
              </div>
              <div class="form-field" style="flex:0 0 120px">
                <label class="form-label">Delay (ms)</label>
                <input v-model.number="currentResponse.delay" type="number" class="input mono" min="0" placeholder="0" />
              </div>
              <div class="form-field">
                <label class="form-label">Label</label>
                <input v-model="currentResponse.label" class="input" placeholder="Success / Error / Empty…" />
              </div>
              <div class="form-field" style="flex:0 0 auto; justify-content:flex-end">
                <label class="form-label" style="text-align:right">Active</label>
                <button
                  class="btn btn-xs"
                  :class="isActiveResponse(currentResponse) ? 'btn-primary' : 'btn-secondary'"
                  @click="setActiveResponse(selectedResponse)"
                >
                  {{ isActiveResponse(currentResponse) ? 'Serving' : 'Set Active' }}
                </button>
              </div>
            </div>

            <!-- Response headers -->
            <div class="re-section">
              <div class="re-section-header">
                <span>Response Headers</span>
                <button class="btn btn-ghost btn-xs" @click="addResponseHeader">+ Add</button>
              </div>
              <div v-if="!currentResponse.headers?.length" class="kv-empty kv-empty-sm">No custom headers</div>
              <div v-else class="kv-list kv-list-sm">
                <div v-for="(h, i) in currentResponse.headers" :key="i" class="kv-row">
                  <input type="checkbox" v-model="h.enabled" class="kv-enable" />
                  <input v-model="h.key" class="input kv-input mono" placeholder="X-Custom-Header" />
                  <input v-model="h.value" class="input kv-input mono" placeholder="value" />
                  <button class="kv-delete" @click="currentResponse.headers.splice(i,1)">
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                  </button>
                </div>
              </div>
            </div>

            <!-- Response body -->
            <div class="re-section re-body">
              <div class="re-section-header">
                <span>Response Body</span>
                <button class="btn btn-ghost btn-xs" @click="formatBody">Format JSON</button>
              </div>
              <textarea
                v-model="currentResponse.body"
                class="textarea code-textarea mono"
                rows="16"
                placeholder='{\n  "id": 1,\n  "name": "John Doe"\n}'
                spellcheck="false"
              />
            </div>
          </div>
        </div>
      </div>

      <!-- LOAD TEST tab -->
      <div v-if="activeTab === 'loadtest'" class="tab-pane fade-in">
        <div class="lt-header">
          <div>
            <div class="lt-title">Load Test Simulation</div>
            <div class="lt-subtitle">Simulate real-world API failures, latency, and limits</div>
          </div>
          <label class="switch">
            <input type="checkbox" v-model="localRoute.loadTest.enabled" />
            <span class="switch-track" :class="{ on: localRoute.loadTest.enabled }">
              <span class="switch-thumb" />
            </span>
            <span class="switch-label">{{ localRoute.loadTest.enabled ? 'ENABLED' : 'DISABLED' }}</span>
          </label>
        </div>

        <div class="lt-grid" :class="{ disabled: !localRoute.loadTest.enabled }">
          <div class="lt-card">
            <div class="lt-card-icon amber">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12,6 12,12 16,14"/></svg>
            </div>
            <div class="lt-card-content">
              <div class="lt-card-title">Random Delay</div>
              <div class="lt-card-desc">Add variable latency to every response</div>
              <div class="lt-inputs">
                <div class="form-field">
                  <label class="form-label">Min (ms)</label>
                  <input v-model.number="localRoute.loadTest.minDelay" type="number" class="input mono" min="0" placeholder="0" :disabled="!localRoute.loadTest.enabled" />
                </div>
                <div class="lt-range-sep">—</div>
                <div class="form-field">
                  <label class="form-label">Max (ms)</label>
                  <input v-model.number="localRoute.loadTest.maxDelay" type="number" class="input mono" min="0" placeholder="500" :disabled="!localRoute.loadTest.enabled" />
                </div>
              </div>
            </div>
          </div>

          <div class="lt-card">
            <div class="lt-card-icon red">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
            </div>
            <div class="lt-card-content">
              <div class="lt-card-title">Error Injection</div>
              <div class="lt-card-desc">Randomly return 500 errors at a given rate</div>
              <div class="lt-inputs">
                <div class="form-field">
                  <label class="form-label">Error Rate (%)</label>
                  <input v-model.number="localRoute.loadTest.errorRate" type="number" class="input mono" min="0" max="100" placeholder="0" :disabled="!localRoute.loadTest.enabled" />
                </div>
                <div class="lt-preview" v-if="localRoute.loadTest.errorRate > 0">
                  ~{{ localRoute.loadTest.errorRate }}% of requests → 500
                </div>
              </div>
            </div>
          </div>

          <div class="lt-card">
            <div class="lt-card-icon red">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
            </div>
            <div class="lt-card-content">
              <div class="lt-card-title">Timeout Simulation</div>
              <div class="lt-card-desc">Force a 504 after a set amount of time</div>
              <div class="lt-inputs">
                <div class="form-field">
                  <label class="form-label">Timeout After (ms)</label>
                  <input v-model.number="localRoute.loadTest.timeoutAfter" type="number" class="input mono" min="0" placeholder="0 = disabled" :disabled="!localRoute.loadTest.enabled" />
                </div>
              </div>
            </div>
          </div>

          <div class="lt-card">
            <div class="lt-card-icon cyan">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>
            </div>
            <div class="lt-card-content">
              <div class="lt-card-title">Rate Limiting</div>
              <div class="lt-card-desc">Return 429 when limit exceeded in window</div>
              <div class="lt-inputs">
                <div class="form-field">
                  <label class="form-label">Max Requests</label>
                  <input v-model.number="localRoute.loadTest.rateLimitCount" type="number" class="input mono" min="0" placeholder="0 = off" :disabled="!localRoute.loadTest.enabled" />
                </div>
                <div class="lt-range-sep">per</div>
                <div class="form-field">
                  <label class="form-label">Window (sec)</label>
                  <input v-model.number="localRoute.loadTest.rateLimitWindow" type="number" class="input mono" min="1" placeholder="60" :disabled="!localRoute.loadTest.enabled" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Save indicator -->
    <div v-if="saveMsg" class="save-toast" :class="saveMsg.type">
      {{ saveMsg.text }}
    </div>

    <!-- Delete confirm -->
    <Teleport to="body">
      <div v-if="showDeleteConfirm" class="modal-backdrop" @click.self="showDeleteConfirm = false">
        <div class="modal modal-sm fade-in">
          <div class="modal-header">
            <span style="font-size:14px;font-weight:600;color:var(--ph-red)">Delete Route</span>
          </div>
          <p class="modal-text">Delete <strong class="mono">{{ route.method }} {{ route.path }}</strong>? This cannot be undone.</p>
          <div class="modal-actions">
            <button class="btn btn-secondary" @click="showDeleteConfirm = false">Cancel</button>
            <button class="btn btn-danger" @click="confirmDelete" :disabled="deleting">{{ deleting ? 'Deleting…' : 'Delete' }}</button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { useProjectStore } from '~/stores/project'
import { useClipboard } from '@vueuse/core'

const props = defineProps<{ route: any; project: any }>()
const emit = defineEmits(['save', 'delete'])

const store = useProjectStore()
const { copy } = useClipboard()

const localRoute = ref(JSON.parse(JSON.stringify(props.route)))
const selectedResponse = ref(0)
const activeTab = ref('responses')
const saving = ref(false)
const deleting = ref(false)
const showDeleteConfirm = ref(false)
const urlCopied = ref(false)
const saveMsg = ref<{ text: string; type: string } | null>(null)

const httpMethods = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'HEAD']

const currentResponse = computed(() => localRoute.value.responses?.[selectedResponse.value])

const tabs = computed(() => [
  { id: 'general', label: 'General' },
  { id: 'params', label: 'Params', count: localRoute.value.queryParams?.filter((p: any) => p.enabled)?.length },
  { id: 'headers', label: 'Headers', count: localRoute.value.requestHeaders?.filter((h: any) => h.enabled)?.length },
  { id: 'responses', label: 'Responses', count: localRoute.value.responses?.length },
  { id: 'loadtest', label: 'Load Test' },
])

function statusClass(code: number) {
  if (code < 300) return 'status-2xx'
  if (code < 400) return 'status-3xx'
  if (code < 500) return 'status-4xx'
  return 'status-5xx'
}

function isActiveResponse(resp: any) {
  if (!localRoute.value.activeResponseId) return localRoute.value.responses?.indexOf(resp) === 0
  return resp._id?.toString() === localRoute.value.activeResponseId?.toString()
}

function setActiveResponse(idx: number) {
  const resp = localRoute.value.responses[idx]
  localRoute.value.activeResponseId = resp._id || null
}

function addResponse() {
  if (!localRoute.value.responses) localRoute.value.responses = []
  localRoute.value.responses.push({
    statusCode: 200,
    body: '{}',
    contentType: 'application/json',
    delay: 0,
    headers: [],
    label: 'New Response',
    isActive: false,
  })
  selectedResponse.value = localRoute.value.responses.length - 1
}

function removeResponse(i: number) {
  localRoute.value.responses.splice(i, 1)
  if (selectedResponse.value >= localRoute.value.responses.length) {
    selectedResponse.value = Math.max(0, localRoute.value.responses.length - 1)
  }
}

function addResponseHeader() {
  if (!currentResponse.value.headers) currentResponse.value.headers = []
  currentResponse.value.headers.push({ key: '', value: '', enabled: true })
}

function formatBody() {
  if (!currentResponse.value?.body) return
  try {
    currentResponse.value.body = JSON.stringify(JSON.parse(currentResponse.value.body), null, 2)
  } catch {}
}

function addParam() {
  if (!localRoute.value.queryParams) localRoute.value.queryParams = []
  localRoute.value.queryParams.push({ key: '', value: '', description: '', required: false, enabled: true })
}

function removeParam(i: number) {
  localRoute.value.queryParams.splice(i, 1)
}

function addHeader() {
  if (!localRoute.value.requestHeaders) localRoute.value.requestHeaders = []
  localRoute.value.requestHeaders.push({ key: '', value: '', enabled: true })
}

function removeHeader(i: number) {
  localRoute.value.requestHeaders.splice(i, 1)
}

function toggleActive() {
  localRoute.value.isActive = !localRoute.value.isActive
}

async function saveRoute() {
  saving.value = true
  try {
    const updated = await store.updateRoute(localRoute.value._id, localRoute.value)
    emit('save', updated)
    showSaveMsg('Changes saved', 'success')
  } catch {
    showSaveMsg('Save failed', 'error')
  } finally {
    saving.value = false
  }
}

function showSaveMsg(text: string, type: string) {
  saveMsg.value = { text, type }
  setTimeout(() => { saveMsg.value = null }, 2000)
}

function copyMockUrl() {
  if (!props.project) return
  const base = typeof window !== 'undefined' ? window.location.origin : ''
  const url = `${base}/api/mock/${props.project.slug}${localRoute.value.path}`
  copy(url)
  urlCopied.value = true
  setTimeout(() => { urlCopied.value = false }, 2000)
}

async function confirmDelete() {
  deleting.value = true
  try {
    await store.deleteRoute(localRoute.value._id)
    emit('delete')
  } finally {
    deleting.value = false
    showDeleteConfirm.value = false
  }
}
</script>

<style scoped>
.route-editor {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
  position: relative;
}

/* Header */
.editor-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 16px;
  border-bottom: 1px solid var(--border-dim);
  background: var(--bg-surface);
  flex-shrink: 0;
  gap: 12px;
}

.eh-route {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex: 1;
}

.eh-method { font-size: 10px; flex-shrink: 0; }

.eh-path {
  font-size: 13px;
  color: var(--text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.eh-name {
  font-size: 12px;
  color: var(--text-dim);
  white-space: nowrap;
}

.eh-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.btn-xs { padding: 4px 10px; font-size: 11px; }

.active-toggle {
  color: var(--ph-green) !important;
}

.toggle-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--text-dim);
  flex-shrink: 0;
}
.toggle-dot.on { background: var(--ph-green); box-shadow: 0 0 6px var(--ph-green); }

/* Tabs */
.editor-tabs {
  display: flex;
  border-bottom: 1px solid var(--border-dim);
  background: var(--bg-base);
  padding: 0 12px;
  flex-shrink: 0;
  gap: 0;
}

.editor-tab {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 9px 14px;
  background: none;
  border: none;
  cursor: pointer;
  font-family: var(--font-mono);
  font-size: 11px;
  font-weight: 500;
  color: var(--text-dim);
  border-bottom: 2px solid transparent;
  margin-bottom: -1px;
  transition: all 0.12s;
  letter-spacing: 0.03em;
  text-transform: uppercase;
}

.editor-tab:hover { color: var(--text-secondary); }
.editor-tab.active { color: var(--ph-green); border-bottom-color: var(--ph-green); }

.tab-count {
  font-size: 9px;
  background: var(--bg-elevated);
  color: var(--text-dim);
  padding: 1px 4px;
  border-radius: 10px;
}

/* Body */
.editor-body {
  flex: 1;
  overflow-y: auto;
  padding: 20px;
}

.tab-pane { animation: fadeIn 0.15s ease; }

/* General tab */
.field-grid { display: flex; flex-direction: column; gap: 14px; max-width: 640px; }
.form-row { display: flex; gap: 10px; align-items: flex-start; }
.form-field { display: flex; flex-direction: column; gap: 5px; flex: 1; }

.form-label {
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.08em;
  color: var(--text-secondary);
  text-transform: uppercase;
  font-family: var(--font-mono);
}

.toggle-cb {
  width: 14px;
  height: 14px;
  accent-color: var(--ph-green);
  cursor: pointer;
}

.toggle-hint {
  font-weight: 400;
  text-transform: none;
  letter-spacing: 0;
  color: var(--text-dim);
}

.section-divider {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 20px 0 10px;
  font-family: var(--font-mono);
  font-size: 11px;
  font-weight: 600;
  color: var(--text-secondary);
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.section-hint {
  font-weight: 400;
  text-transform: none;
  letter-spacing: 0;
  color: var(--text-dim);
  font-size: 11px;
}

.code-editor-wrap { max-width: 800px; }

.code-textarea {
  resize: vertical;
  min-height: 120px;
  font-size: 12px;
  line-height: 1.6;
  tab-size: 2;
}

/* KV rows */
.kv-section { max-width: 900px; }

.kv-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
}

.kv-title {
  font-family: var(--font-mono);
  font-size: 11px;
  font-weight: 600;
  color: var(--text-secondary);
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.kv-empty {
  padding: 20px;
  text-align: center;
  color: var(--text-dim);
  font-size: 12px;
  font-family: var(--font-mono);
  border: 1px dashed var(--border-dim);
  border-radius: var(--radius-md);
}

.kv-empty-sm { padding: 10px; }

.kv-list { display: flex; flex-direction: column; gap: 4px; }
.kv-list-sm .kv-row { font-size: 12px; }

.kv-row-header {
  display: flex;
  gap: 6px;
  padding: 0 4px 4px;
  font-family: var(--font-mono);
  font-size: 9px;
  color: var(--text-dim);
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.kv-row {
  display: flex;
  gap: 6px;
  align-items: center;
}

.kv-enable {
  width: 14px;
  height: 14px;
  flex-shrink: 0;
  accent-color: var(--ph-green);
  cursor: pointer;
}

.kv-input { font-size: 12px; }

.kv-delete {
  background: none;
  border: none;
  cursor: pointer;
  color: var(--text-dim);
  padding: 4px;
  border-radius: 3px;
  display: flex;
  flex-shrink: 0;
  transition: color 0.1s;
}
.kv-delete:hover { color: var(--ph-red); }

/* Responses tab */
.responses-layout {
  display: flex;
  gap: 16px;
  height: 100%;
  min-height: 500px;
}

.responses-sidebar {
  width: 160px;
  min-width: 160px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.rs-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}

.rs-title {
  font-family: var(--font-mono);
  font-size: 9px;
  font-weight: 600;
  color: var(--text-dim);
  text-transform: uppercase;
  letter-spacing: 0.1em;
}

.rs-item {
  padding: 8px 10px;
  border: 1px solid var(--border-dim);
  border-radius: var(--radius-md);
  cursor: pointer;
  position: relative;
  transition: all 0.1s;
}

.rs-item:hover { border-color: var(--border-bright); background: var(--bg-hover); }
.rs-item.active { border-color: var(--ph-green-dim); background: var(--ph-green-glow); }

.rs-item-top { display: flex; align-items: center; gap: 6px; margin-bottom: 3px; }

.rs-status { font-size: 14px; font-weight: 700; }

.rs-active-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--ph-green);
  box-shadow: 0 0 6px var(--ph-green);
  flex-shrink: 0;
}

.rs-label { font-size: 11px; color: var(--text-secondary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

.rs-delete {
  position: absolute;
  top: 4px;
  right: 4px;
  background: none;
  border: none;
  cursor: pointer;
  color: var(--text-dim);
  padding: 2px;
  opacity: 0;
  border-radius: 3px;
  display: flex;
  transition: opacity 0.1s, color 0.1s;
}
.rs-item:hover .rs-delete { opacity: 1; }
.rs-delete:hover { color: var(--ph-red); }

/* Response editor */
.response-editor {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
}

.re-row { display: flex; gap: 10px; align-items: flex-end; flex-wrap: wrap; }

.re-section {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.re-section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-family: var(--font-mono);
  font-size: 10px;
  font-weight: 600;
  color: var(--text-secondary);
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.re-body { flex: 1; }
.re-body .code-textarea { min-height: 280px; }

/* Load test */
.lt-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  margin-bottom: 24px;
  padding-bottom: 20px;
  border-bottom: 1px solid var(--border-dim);
}

.lt-title { font-size: 16px; font-weight: 600; color: var(--text-primary); margin-bottom: 4px; }
.lt-subtitle { font-size: 13px; color: var(--text-secondary); }

.switch { display: flex; align-items: center; gap: 8px; cursor: pointer; user-select: none; }
.switch input { display: none; }

.switch-track {
  width: 40px;
  height: 22px;
  border-radius: 11px;
  background: var(--bg-elevated);
  border: 1px solid var(--border-bright);
  position: relative;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  padding: 2px;
}

.switch-track.on {
  background: var(--ph-green-glow);
  border-color: var(--ph-green-dim);
  box-shadow: 0 0 8px var(--ph-green-glow);
}

.switch-thumb {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: var(--text-dim);
  transition: all 0.2s;
}

.switch-track.on .switch-thumb {
  transform: translateX(18px);
  background: var(--ph-green);
}

.switch-label {
  font-family: var(--font-mono);
  font-size: 10px;
  font-weight: 700;
  color: var(--text-dim);
  letter-spacing: 0.1em;
}

.switch-track.on + .switch-label { color: var(--ph-green); }

.lt-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
  max-width: 900px;
  transition: opacity 0.2s;
}

.lt-grid.disabled { opacity: 0.35; pointer-events: none; }

.lt-card {
  background: var(--bg-surface);
  border: 1px solid var(--border-base);
  border-radius: var(--radius-lg);
  padding: 16px;
  display: flex;
  gap: 14px;
}

.lt-card-icon {
  width: 36px;
  height: 36px;
  border-radius: var(--radius-md);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.lt-card-icon.amber { background: var(--ph-amber-glow); color: var(--ph-amber); border: 1px solid rgba(255,184,0,0.2); }
.lt-card-icon.red { background: var(--ph-red-glow); color: var(--ph-red); border: 1px solid rgba(255,68,102,0.2); }
.lt-card-icon.cyan { background: var(--ph-cyan-glow); color: var(--ph-cyan); border: 1px solid rgba(0,212,255,0.2); }

.lt-card-content { flex: 1; }
.lt-card-title { font-size: 13px; font-weight: 600; color: var(--text-primary); margin-bottom: 4px; }
.lt-card-desc { font-size: 12px; color: var(--text-secondary); margin-bottom: 12px; }

.lt-inputs { display: flex; align-items: flex-end; gap: 8px; }
.lt-range-sep { font-size: 14px; color: var(--text-dim); padding-bottom: 9px; }

.lt-preview {
  font-family: var(--font-mono);
  font-size: 11px;
  color: var(--ph-red);
  padding: 6px 8px;
  background: var(--ph-red-glow);
  border-radius: var(--radius-sm);
  white-space: nowrap;
  align-self: flex-end;
  margin-bottom: 1px;
}

/* Save toast */
.save-toast {
  position: absolute;
  bottom: 16px;
  right: 16px;
  padding: 8px 14px;
  border-radius: var(--radius-md);
  font-family: var(--font-mono);
  font-size: 12px;
  font-weight: 500;
  animation: fadeIn 0.15s ease;
  z-index: 50;
}

.save-toast.success {
  background: var(--ph-green-glow);
  border: 1px solid var(--ph-green-dim);
  color: var(--ph-green);
}
.save-toast.error {
  background: var(--ph-red-glow);
  border: 1px solid rgba(255,68,102,0.3);
  color: var(--ph-red);
}

/* Modal */
.modal-backdrop {
  position: fixed; inset: 0;
  background: rgba(0,0,0,0.7);
  backdrop-filter: blur(4px);
  display: flex; align-items: center; justify-content: center;
  z-index: 1000; padding: 20px;
}
.modal {
  background: var(--bg-elevated);
  border: 1px solid var(--border-bright);
  border-radius: var(--radius-lg);
  padding: 24px; width: 100%; max-width: 400px;
  box-shadow: 0 24px 64px rgba(0,0,0,0.6);
}
.modal-sm { max-width: 360px; }
.modal-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; }
.modal-text { font-size: 13px; color: var(--text-secondary); margin-bottom: 20px; line-height: 1.6; }
.modal-actions { display: flex; justify-content: flex-end; gap: 8px; }
</style>
