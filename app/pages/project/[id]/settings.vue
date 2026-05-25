<template>
  <div class="settings-page">
    <div class="settings-header">
      <h2 class="settings-title">Project Settings</h2>
    </div>

    <div class="settings-body">
      <form v-if="localProject" @submit.prevent="save" class="settings-form">
        <div class="form-section">
          <div class="section-label">General</div>
          <div class="form-field">
            <label class="form-label">Project Name</label>
            <input v-model="localProject.name" class="input" required />
          </div>
          <div class="form-field">
            <label class="form-label">Slug <span class="form-hint">used in mock base URL</span></label>
            <div class="input-prefix-wrap">
              <span class="input-prefix mono">/api/mock/</span>
              <input v-model="localProject.slug" class="input input-with-prefix mono" />
            </div>
          </div>
          <div class="form-field">
            <label class="form-label">Description</label>
            <textarea v-model="localProject.description" class="textarea" rows="3" />
          </div>
        </div>

        <div class="form-section">
          <div class="section-label">Mock Base URL</div>
          <div class="mock-url-display">
            <code class="mock-url-code">{{ mockBaseUrl }}</code>
            <button type="button" class="btn btn-secondary btn-sm" @click="copyUrl">
              {{ copied ? 'Copied!' : 'Copy' }}
            </button>
          </div>
          <p class="field-hint">Append your route paths to this base URL to test your mocks.</p>
        </div>

        <div class="form-actions">
          <button type="button" class="btn btn-danger" @click="showDelete = true">Delete Project</button>
          <button type="submit" class="btn btn-primary" :disabled="saving">
            {{ saving ? 'Saving…' : 'Save Changes' }}
          </button>
        </div>

        <div v-if="msg" class="save-msg" :class="msg.type">{{ msg.text }}</div>
      </form>
    </div>

    <Teleport to="body">
      <div v-if="showDelete" class="modal-backdrop" @click.self="showDelete = false">
        <div class="modal fade-in">
          <div class="modal-header">
            <span style="font-size:14px;font-weight:600;color:var(--ph-red)">Delete Project</span>
          </div>
          <p class="modal-text">Delete <strong>{{ localProject?.name }}</strong> and all its routes? This is irreversible.</p>
          <div class="modal-actions">
            <button class="btn btn-secondary" @click="showDelete = false">Cancel</button>
            <button class="btn btn-danger" @click="handleDelete" :disabled="deleting">{{ deleting ? 'Deleting…' : 'Delete' }}</button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { useProjectStore } from '~/stores/project'
import { useClipboard } from '@vueuse/core'

const route = useRoute()
const store = useProjectStore()
const { currentProject } = storeToRefs(store)
const { copy, copied } = useClipboard()

const localProject = ref<any>(null)
const saving = ref(false)
const deleting = ref(false)
const showDelete = ref(false)
const msg = ref<{ text: string; type: string } | null>(null)

watch(currentProject, (p) => {
  if (p) localProject.value = JSON.parse(JSON.stringify(p))
}, { immediate: true })

const mockBaseUrl = computed(() => {
  if (!localProject.value) return ''
  const base = typeof window !== 'undefined' ? window.location.origin : ''
  return `${base}/api/mock/${localProject.value.slug}`
})

function copyUrl() { copy(mockBaseUrl.value) }

async function save() {
  saving.value = true
  try {
    await $fetch(`/api/projects/${localProject.value._id}`, {
      method: 'PUT',
      body: localProject.value,
    })
    msg.value = { text: 'Settings saved', type: 'success' }
    setTimeout(() => msg.value = null, 2000)
  } catch {
    msg.value = { text: 'Save failed', type: 'error' }
  } finally {
    saving.value = false
  }
}

async function handleDelete() {
  deleting.value = true
  try {
    await store.deleteProject(localProject.value._id)
    navigateTo('/')
  } finally {
    deleting.value = false
  }
}
</script>

<style scoped>
.settings-page { max-width: 640px; margin: 0 auto; padding: 40px 24px; }

.settings-header { margin-bottom: 32px; }
.settings-title { font-size: 18px; font-weight: 700; color: var(--text-primary); }

.settings-form { display: flex; flex-direction: column; gap: 28px; }

.form-section { display: flex; flex-direction: column; gap: 14px; }

.section-label {
  font-family: var(--font-mono);
  font-size: 10px;
  font-weight: 700;
  color: var(--text-dim);
  text-transform: uppercase;
  letter-spacing: 0.12em;
  padding-bottom: 8px;
  border-bottom: 1px solid var(--border-dim);
}

.form-field { display: flex; flex-direction: column; gap: 5px; }

.form-label {
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.06em;
  color: var(--text-secondary);
  text-transform: uppercase;
  font-family: var(--font-mono);
}

.form-hint { font-weight: 400; color: var(--text-dim); text-transform: none; letter-spacing: 0; }

.input-prefix-wrap {
  display: flex;
  border: 1px solid var(--border-base);
  border-radius: var(--radius-md);
  overflow: hidden;
  background: var(--bg-surface);
}
.input-prefix-wrap:focus-within {
  border-color: var(--ph-green-dim);
  box-shadow: 0 0 0 2px var(--ph-green-glow);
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
.input-with-prefix { border: none; border-radius: 0; background: transparent; }
.input-with-prefix:focus { box-shadow: none; }

.mock-url-display {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  background: var(--bg-surface);
  border: 1px solid var(--border-base);
  border-radius: var(--radius-md);
}

.mock-url-code {
  font-family: var(--font-mono);
  font-size: 13px;
  color: var(--ph-cyan-dim);
  flex: 1;
  word-break: break-all;
}

.btn-sm { padding: 5px 12px; font-size: 11px; }

.field-hint { font-size: 12px; color: var(--text-dim); margin-top: -4px; }

.form-actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: 8px;
}

.save-msg {
  font-family: var(--font-mono);
  font-size: 12px;
  padding: 8px 12px;
  border-radius: var(--radius-md);
}
.save-msg.success { color: var(--ph-green); background: var(--ph-green-glow); border: 1px solid var(--ph-green-dim); }
.save-msg.error { color: var(--ph-red); background: var(--ph-red-glow); border: 1px solid rgba(255,68,102,0.3); }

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
  padding: 24px; width: 100%; max-width: 380px;
  box-shadow: 0 24px 64px rgba(0,0,0,0.6);
}
.modal-header { margin-bottom: 14px; }
.modal-text { font-size: 13px; color: var(--text-secondary); margin-bottom: 20px; line-height: 1.6; }
.modal-actions { display: flex; justify-content: flex-end; gap: 8px; }
</style>
