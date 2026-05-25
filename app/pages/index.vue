<template>
  <div class="home-page">
    <!-- Hero header -->
    <div class="hero">
      <div class="hero-terminal">
        <span class="hero-prompt">$</span>
        <span class="hero-cmd"> stubstitute</span>
        <span class="hero-flag"> --init</span>
        <span class="cursor" />
      </div>
      <p class="hero-sub">Mock any API. Define routes, responses, delays, errors. No backend needed.</p>
      <div class="hero-actions">
        <button class="btn btn-primary" @click="showCreate = true">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          New Project
        </button>
        <div class="hero-stats" v-if="!loading">
          <span class="stat"><span class="stat-num">{{ projects.length }}</span> project{{ projects.length !== 1 ? 's' : '' }}</span>
          <span class="stat-dot">·</span>
          <span class="stat"><span class="stat-num">{{ totalRoutes }}</span> route{{ totalRoutes !== 1 ? 's' : '' }}</span>
        </div>
      </div>
    </div>

    <!-- Projects grid -->
    <div class="projects-section">
      <div v-if="loading" class="projects-grid">
        <div v-for="i in 3" :key="i" class="project-card skeleton" />
      </div>

      <div v-else-if="projects.length === 0" class="empty-state">
        <div class="empty-icon">
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M8 12h8M12 8v8"/></svg>
        </div>
        <h3 class="empty-title">No projects yet</h3>
        <p class="empty-desc">Create your first mock API project to get started.</p>
        <button class="btn btn-primary" @click="showCreate = true">Create Project</button>
      </div>

      <div v-else class="projects-grid">
        <div
          v-for="project in projects"
          :key="project._id"
          class="project-card fade-in"
          @click="navigateTo(`/project/${project._id}`)"
        >
          <div class="pc-header">
            <div class="pc-slug mono">/{{ project.slug }}</div>
            <button
              class="pc-delete"
              @click.stop="confirmDelete(project)"
              title="Delete project"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3,6 5,6 21,6"/><path d="M19,6l-1,14a2,2,0,0,1-2,2H8a2,2,0,0,1-2-2L5,6"/><path d="M10,11v6M14,11v6"/><path d="M9,6V4a1,1,0,0,1,1-1h4a1,1,0,0,1,1,1V6"/></svg>
            </button>
          </div>

          <div class="pc-name">{{ project.name }}</div>
          <div v-if="project.description" class="pc-desc">{{ project.description }}</div>

          <div class="pc-footer">
            <span class="pc-count">
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14,2 14,8 20,8"/></svg>
              {{ project.routeCount || 0 }} route{{ project.routeCount !== 1 ? 's' : '' }}
            </span>
            <span class="pc-date">{{ formatDate(project.createdAt) }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Create project modal -->
    <Teleport to="body">
      <div v-if="showCreate" class="modal-backdrop" @click.self="showCreate = false">
        <div class="modal fade-in">
          <div class="modal-header">
            <span class="modal-title mono">init_project()</span>
            <button class="btn btn-ghost" style="padding:4px" @click="showCreate = false">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
          </div>

          <form @submit.prevent="handleCreate" class="modal-form">
            <div class="form-field">
              <label class="form-label">Project Name <span class="req">*</span></label>
              <input v-model="form.name" class="input" placeholder="My Awesome API" @input="autoSlug" required />
            </div>

            <div class="form-field">
              <label class="form-label">Slug <span class="form-hint">used in mock URL</span></label>
              <div class="input-prefix-wrap">
                <span class="input-prefix mono">/api/mock/</span>
                <input v-model="form.slug" class="input input-with-prefix mono" placeholder="my-awesome-api" />
              </div>
            </div>

            <div class="form-field">
              <label class="form-label">Description <span class="form-hint">optional</span></label>
              <textarea v-model="form.description" class="textarea" rows="2" placeholder="What does this project mock?" />
            </div>

            <div class="modal-actions">
              <button type="button" class="btn btn-secondary" @click="showCreate = false">Cancel</button>
              <button type="submit" class="btn btn-primary" :disabled="creating">
                <span v-if="creating">Creating…</span>
                <span v-else>Create Project</span>
              </button>
            </div>

            <div v-if="createError" class="form-error">{{ createError }}</div>
          </form>
        </div>
      </div>
    </Teleport>

    <!-- Delete confirm modal -->
    <Teleport to="body">
      <div v-if="deleteTarget" class="modal-backdrop" @click.self="deleteTarget = null">
        <div class="modal modal-sm fade-in">
          <div class="modal-header">
            <span class="modal-title" style="color:var(--ph-red)">Delete Project</span>
          </div>
          <p class="modal-text">
            Delete <strong class="mono">{{ deleteTarget.name }}</strong> and all its routes? This cannot be undone.
          </p>
          <div class="modal-actions">
            <button class="btn btn-secondary" @click="deleteTarget = null">Cancel</button>
            <button class="btn btn-danger" @click="handleDelete" :disabled="deleting">
              {{ deleting ? 'Deleting…' : 'Delete' }}
            </button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { useProjectStore } from '~/stores/project'

const store = useProjectStore()
const { projects, loading } = storeToRefs(store)

const showCreate = ref(false)
const creating = ref(false)
const createError = ref('')
const deleteTarget = ref<any>(null)
const deleting = ref(false)

const form = reactive({ name: '', slug: '', description: '' })

const totalRoutes = computed(() => projects.value.reduce((s: number, p: any) => s + (p.routeCount || 0), 0))

onMounted(() => store.loadProjects())

function autoSlug() {
  form.slug = form.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

async function handleCreate() {
  createError.value = ''
  creating.value = true
  try {
    const project = await store.createProject(form)
    showCreate.value = false
    Object.assign(form, { name: '', slug: '', description: '' })
    navigateTo(`/project/${project._id}`)
  } catch (e: any) {
    createError.value = e?.data?.message || 'Failed to create project'
  } finally {
    creating.value = false
  }
}

function confirmDelete(project: any) {
  deleteTarget.value = project
}

async function handleDelete() {
  if (!deleteTarget.value) return
  deleting.value = true
  try {
    await store.deleteProject(deleteTarget.value._id)
    deleteTarget.value = null
  } finally {
    deleting.value = false
  }
}

function formatDate(d: string) {
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}
</script>

<style scoped>
.home-page {
  min-height: 100vh;
  padding: 0;
}

.hero {
  padding: 48px 40px 36px;
  border-bottom: 1px solid var(--border-dim);
  background: linear-gradient(180deg, var(--bg-surface) 0%, transparent 100%);
}

.hero-terminal {
  font-family: var(--font-mono);
  font-size: 22px;
  font-weight: 500;
  margin-bottom: 12px;
}

.hero-prompt { color: var(--ph-green); }
.hero-cmd    { color: var(--text-primary); }
.hero-flag   { color: var(--ph-cyan); }

.hero-sub {
  color: var(--text-secondary);
  font-size: 14px;
  max-width: 480px;
  margin-bottom: 24px;
}

.hero-actions {
  display: flex;
  align-items: center;
  gap: 20px;
}

.hero-stats {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: var(--text-dim);
}

.stat { font-size: 13px; }
.stat-num {
  font-family: var(--font-mono);
  color: var(--text-secondary);
  font-weight: 600;
}
.stat-dot { color: var(--border-bright); }

.projects-section {
  padding: 28px 40px;
}

.projects-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 14px;
}

.project-card {
  background: var(--bg-surface);
  border: 1px solid var(--border-base);
  border-radius: var(--radius-lg);
  padding: 16px 18px;
  cursor: pointer;
  transition: border-color 0.15s, box-shadow 0.15s, transform 0.1s;
  position: relative;
}

.project-card:hover {
  border-color: var(--border-bright);
  box-shadow: 0 0 0 1px var(--border-bright), 0 4px 20px rgba(0,0,0,0.3);
  transform: translateY(-1px);
}

.project-card.skeleton {
  height: 120px;
  background: linear-gradient(90deg, var(--bg-surface) 25%, var(--bg-elevated) 50%, var(--bg-surface) 75%);
  background-size: 200% 100%;
  animation: shimmer 1.5s infinite;
  cursor: default;
}

@keyframes shimmer {
  0%   { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}

.pc-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}

.pc-slug {
  font-size: 11px;
  color: var(--ph-cyan-dim);
  font-weight: 500;
}

.pc-delete {
  background: none;
  border: none;
  cursor: pointer;
  color: var(--text-dim);
  padding: 3px;
  border-radius: 4px;
  display: flex;
  align-items: center;
  opacity: 0;
  transition: opacity 0.1s, color 0.1s;
}

.project-card:hover .pc-delete { opacity: 1; }
.pc-delete:hover { color: var(--ph-red); }

.pc-name {
  font-size: 15px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 4px;
}

.pc-desc {
  font-size: 12px;
  color: var(--text-secondary);
  margin-bottom: 12px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.pc-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 14px;
  padding-top: 10px;
  border-top: 1px solid var(--border-dim);
}

.pc-count {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  color: var(--text-dim);
  font-family: var(--font-mono);
}

.pc-date {
  font-size: 11px;
  color: var(--text-dim);
}

/* Empty state */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 80px 20px;
  text-align: center;
  gap: 12px;
}

.empty-icon { color: var(--border-bright); }
.empty-title { font-size: 16px; font-weight: 600; color: var(--text-secondary); }
.empty-desc { font-size: 13px; color: var(--text-dim); max-width: 300px; margin-bottom: 4px; }

/* Modal */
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
  max-width: 440px;
  box-shadow: 0 24px 64px rgba(0,0,0,0.6);
}

.modal-sm { max-width: 360px; }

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

.modal-text {
  font-size: 13px;
  color: var(--text-secondary);
  margin-bottom: 20px;
  line-height: 1.6;
}

.modal-form { display: flex; flex-direction: column; gap: 14px; }

.form-field { display: flex; flex-direction: column; gap: 5px; }

.form-label {
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.06em;
  color: var(--text-secondary);
  text-transform: uppercase;
  font-family: var(--font-mono);
}

.form-hint {
  font-weight: 400;
  color: var(--text-dim);
  text-transform: none;
  letter-spacing: 0;
}

.req { color: var(--ph-red); }

.input-prefix-wrap {
  display: flex;
  align-items: stretch;
  border: 1px solid var(--border-base);
  border-radius: var(--radius-md);
  overflow: hidden;
  background: var(--bg-surface);
}

.input-prefix {
  display: flex;
  align-items: center;
  padding: 8px 10px;
  background: var(--bg-hover);
  border-right: 1px solid var(--border-base);
  font-size: 11px;
  color: var(--text-dim);
  white-space: nowrap;
}

.input-with-prefix {
  border: none;
  border-radius: 0;
  background: transparent;
}

.input-with-prefix:focus { box-shadow: none; }
.input-prefix-wrap:focus-within {
  border-color: var(--ph-green-dim);
  box-shadow: 0 0 0 2px var(--ph-green-glow);
}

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
