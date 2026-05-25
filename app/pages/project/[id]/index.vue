<template>
  <div class="project-page">
    <!-- Top bar -->
    <div class="topbar">
      <div class="topbar-left">
        <NuxtLink to="/" class="back-btn">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15,18 9,12 15,6"/></svg>
        </NuxtLink>
        <div v-if="currentProject">
          <div class="topbar-title">{{ currentProject.name }}</div>
          <div class="topbar-sub mono">/api/mock/{{ currentProject.slug }}</div>
        </div>
      </div>
      <div class="topbar-right">
        <button class="btn btn-primary btn-sm" @click="openCreate">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Add Route
        </button>
      </div>
    </div>

    <div class="page-body">
      <!-- Routes list (left panel) -->
      <div class="routes-panel">
        <div class="routes-filter">
          <div class="search-wrap">
            <svg class="search-icon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <input v-model="search" class="input search-input" placeholder="Filter routes…" />
          </div>
          <div class="method-filters">
            <button
              v-for="m in methods"
              :key="m"
              class="method-filter"
              :class="{ active: methodFilter === m }"
              @click="methodFilter = methodFilter === m ? '' : m"
            >
              <span :class="`method-badge badge-${m}`">{{ m }}</span>
            </button>
          </div>
        </div>

        <div v-if="loading" class="routes-list">
          <div v-for="i in 4" :key="i" class="route-item skeleton" />
        </div>

        <div v-else-if="filteredRoutes.length === 0" class="routes-empty">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1" style="color:var(--border-bright)"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14,2 14,8 20,8"/><line x1="12" y1="18" x2="12" y2="12"/><line x1="9" y1="15" x2="15" y2="15"/></svg>
          <p>{{ search || methodFilter ? 'No routes match' : 'No routes yet' }}</p>
          <button v-if="!search && !methodFilter" class="btn btn-primary btn-sm" @click="openCreate">Add first route</button>
        </div>

        <div v-else class="routes-list">
          <div
            v-for="route in filteredRoutes"
            :key="route._id"
            class="route-item"
            :class="{ active: selectedRoute?._id === route._id }"
            @click="selectRoute(route)"
          >
            <div class="ri-top">
              <span :class="`method-badge badge-${route.method}`">{{ route.method }}</span>
              <span class="ri-path mono">{{ route.path }}</span>
              <span v-if="!route.isActive" class="ri-inactive-badge">off</span>
            </div>
            <div class="ri-name">{{ route.name }}</div>
            <div class="ri-meta">
              <span class="ri-hits mono">{{ route.hitCount || 0 }} hits</span>
              <span v-if="route.loadTest?.enabled" class="ri-lt-badge">
                <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="22,12 18,12 15,21 9,3 6,12 2,12"/></svg>
                load test
              </span>
            </div>
          </div>
        </div>
      </div>

      <!-- Route editor (right panel) -->
      <div class="editor-panel">
        <div v-if="!selectedRoute" class="editor-empty">
          <div class="editor-empty-inner">
            <div class="editor-empty-icon">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="0.8"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>
            </div>
            <p class="editor-empty-text">Select a route to edit,<br>or create a new one.</p>
            <button class="btn btn-secondary btn-sm" @click="openCreate">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              New Route
            </button>
          </div>
        </div>

        <RouteEditor
          v-else
          :key="selectedRoute._id"
          :route="selectedRoute"
          :project="currentProject"
          @save="handleSave"
          @delete="handleDelete"
        />
      </div>
    </div>

    <!-- Create route slide-in -->
    <Teleport to="body">
      <div v-if="showCreate" class="modal-backdrop" @click.self="showCreate = false">
        <div class="modal fade-in">
          <div class="modal-header">
            <span class="modal-title mono">new_route()</span>
            <button class="btn btn-ghost" style="padding:4px" @click="showCreate = false">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
          </div>

          <form @submit.prevent="handleCreateRoute" class="modal-form">
            <div class="form-row">
              <div class="form-field" style="flex:0 0 130px">
                <label class="form-label">Method</label>
                <select v-model="newRoute.method" class="select">
                  <option v-for="m in methods" :key="m">{{ m }}</option>
                </select>
              </div>
              <div class="form-field" style="flex:1">
                <label class="form-label">Path <span class="req">*</span></label>
                <input v-model="newRoute.path" class="input mono" placeholder="/users/:id" required />
              </div>
            </div>

            <div class="form-field">
              <label class="form-label">Route Name <span class="req">*</span></label>
              <input v-model="newRoute.name" class="input" placeholder="Get User by ID" required />
            </div>

            <div class="form-field">
              <label class="form-label">Description</label>
              <input v-model="newRoute.description" class="input" placeholder="What does this route do?" />
            </div>

            <div class="modal-actions">
              <button type="button" class="btn btn-secondary" @click="showCreate = false">Cancel</button>
              <button type="submit" class="btn btn-primary" :disabled="creating">
                {{ creating ? 'Creating…' : 'Create & Edit' }}
              </button>
            </div>
            <div v-if="createError" class="form-error">{{ createError }}</div>
          </form>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { useProjectStore } from '~/stores/project'

const route = useRoute()
const store = useProjectStore()
const { currentProject, routes, loading } = storeToRefs(store)

const search = ref('')
const methodFilter = ref('')
const selectedRoute = ref<any>(null)
const showCreate = ref(false)
const creating = ref(false)
const createError = ref('')

const methods = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'HEAD']

const newRoute = reactive({
  method: 'GET',
  path: '',
  name: '',
  description: '',
})

const filteredRoutes = computed(() => {
  let list = routes.value
  if (methodFilter.value) list = list.filter((r: any) => r.method === methodFilter.value)
  if (search.value) {
    const q = search.value.toLowerCase()
    list = list.filter((r: any) => r.path.toLowerCase().includes(q) || r.name.toLowerCase().includes(q))
  }
  return list
})

function selectRoute(r: any) {
  selectedRoute.value = r
}

function openCreate() {
  showCreate.value = true
  createError.value = ''
}

async function handleCreateRoute() {
  createError.value = ''
  creating.value = true
  try {
    const created = await store.createRoute({
      ...newRoute,
      projectId: currentProject.value?._id,
    })
    showCreate.value = false
    Object.assign(newRoute, { method: 'GET', path: '', name: '', description: '' })
    selectedRoute.value = created
  } catch (e: any) {
    createError.value = e?.data?.message || 'Failed to create route'
  } finally {
    creating.value = false
  }
}

async function handleSave(updated: any) {
  selectedRoute.value = updated
}

async function handleDelete() {
  selectedRoute.value = null
}
</script>

<style scoped>
.project-page {
  display: flex;
  flex-direction: column;
  height: 100vh;
  overflow: hidden;
}

.topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 20px;
  border-bottom: 1px solid var(--border-dim);
  background: var(--bg-base);
  flex-shrink: 0;
}

.topbar-left { display: flex; align-items: center; gap: 12px; }

.back-btn {
  display: flex;
  align-items: center;
  padding: 6px;
  border-radius: var(--radius-md);
  color: var(--text-secondary);
  text-decoration: none;
  transition: all 0.1s;
  border: 1px solid transparent;
}
.back-btn:hover { color: var(--text-primary); background: var(--bg-hover); border-color: var(--border-base); }

.topbar-title { font-size: 14px; font-weight: 600; color: var(--text-primary); }
.topbar-sub { font-size: 11px; color: var(--ph-cyan-dim); margin-top: 1px; }
.topbar-right { display: flex; gap: 8px; }

.btn-sm { padding: 5px 12px; font-size: 11px; }

.page-body {
  display: flex;
  flex: 1;
  overflow: hidden;
}

/* Routes panel */
.routes-panel {
  width: 300px;
  min-width: 300px;
  border-right: 1px solid var(--border-dim);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: var(--bg-base);
}

.routes-filter {
  padding: 12px;
  border-bottom: 1px solid var(--border-dim);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.search-wrap {
  position: relative;
}

.search-icon {
  position: absolute;
  left: 10px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--text-dim);
  pointer-events: none;
}

.search-input {
  padding-left: 30px;
  font-family: var(--font-ui);
  font-size: 13px;
}

.method-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.method-filter {
  background: none;
  border: none;
  cursor: pointer;
  padding: 2px;
  border-radius: var(--radius-sm);
  opacity: 0.5;
  transition: opacity 0.1s;
}
.method-filter:hover, .method-filter.active { opacity: 1; }

.routes-list {
  flex: 1;
  overflow-y: auto;
  padding: 8px;
}

.routes-empty {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  color: var(--text-dim);
  font-size: 13px;
  text-align: center;
  padding: 40px 20px;
}

.route-item {
  padding: 10px 12px;
  border-radius: var(--radius-md);
  cursor: pointer;
  border: 1px solid transparent;
  margin-bottom: 4px;
  transition: all 0.1s;
}

.route-item:hover {
  background: var(--bg-hover);
  border-color: var(--border-dim);
}

.route-item.active {
  background: var(--bg-active);
  border-color: var(--ph-green-dim);
}

.route-item.skeleton {
  height: 68px;
  background: linear-gradient(90deg, var(--bg-surface) 25%, var(--bg-elevated) 50%, var(--bg-surface) 75%);
  background-size: 200% 100%;
  animation: shimmer 1.5s infinite;
  cursor: default;
}

@keyframes shimmer {
  0%   { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}

.ri-top {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 4px;
}

.ri-path {
  font-size: 12px;
  color: var(--text-primary);
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ri-inactive-badge {
  font-family: var(--font-mono);
  font-size: 9px;
  padding: 1px 5px;
  background: var(--bg-hover);
  border: 1px solid var(--border-base);
  border-radius: 3px;
  color: var(--text-dim);
}

.ri-name {
  font-size: 12px;
  color: var(--text-secondary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ri-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 4px;
}

.ri-hits {
  font-size: 10px;
  color: var(--text-dim);
}

.ri-lt-badge {
  display: flex;
  align-items: center;
  gap: 3px;
  font-family: var(--font-mono);
  font-size: 9px;
  color: var(--ph-amber);
  background: var(--ph-amber-glow);
  border: 1px solid rgba(255,184,0,0.2);
  padding: 1px 5px;
  border-radius: 3px;
}

/* Editor panel */
.editor-panel {
  flex: 1;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.editor-empty {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
}

.editor-empty-inner {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  color: var(--border-bright);
  text-align: center;
}

.editor-empty-text {
  font-size: 13px;
  color: var(--text-dim);
  line-height: 1.7;
}

/* Modal reuse from index page */
.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,0.7);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 20px;
}

.modal {
  background: var(--bg-elevated);
  border: 1px solid var(--border-bright);
  border-radius: var(--radius-lg);
  padding: 24px;
  width: 100%;
  max-width: 500px;
  box-shadow: 0 24px 64px rgba(0,0,0,0.6);
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20px;
}

.modal-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--ph-green);
}

.modal-form { display: flex; flex-direction: column; gap: 14px; }
.form-row { display: flex; gap: 10px; align-items: flex-start; }
.form-field { display: flex; flex-direction: column; gap: 5px; flex: 1; }

.form-label {
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.06em;
  color: var(--text-secondary);
  text-transform: uppercase;
  font-family: var(--font-mono);
}

.req { color: var(--ph-red); }

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 4px;
}

.form-error {
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--ph-red);
  padding: 8px 10px;
  background: var(--ph-red-glow);
  border: 1px solid rgba(255,68,102,0.2);
  border-radius: var(--radius-md);
}
</style>
