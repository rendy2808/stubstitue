<template>
  <div class="app-shell">
    <!-- Sidebar -->
    <aside class="sidebar">
      <div class="sidebar-header">
        <NuxtLink to="/" class="logo-link">
          <span class="logo-bracket">[</span>
          <span class="logo-text glow-green">STUB</span>
          <span class="logo-accent">stitute</span>
          <span class="logo-bracket">]</span>
        </NuxtLink>
        <span class="logo-version">v0.1.0</span>
      </div>

      <nav class="sidebar-nav">
        <div class="nav-section-label">WORKSPACE</div>
        <NuxtLink to="/" class="nav-item" exact-active-class="active">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
          <span>Projects</span>
        </NuxtLink>
        <NuxtLink to="/loadtest" class="nav-item" active-class="active">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
          <span>Load Test</span>
        </NuxtLink>
        <NuxtLink to="/manualtest" class="nav-item" active-class="active">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>
          <span>Manual Test</span>
        </NuxtLink>

        <template v-if="currentProject">
          <div class="nav-divider" />
          <div class="nav-section-label">
            <span class="nav-project-name">{{ currentProject.name }}</span>
          </div>
          <NuxtLink :to="`/project/${currentProject._id}`" class="nav-item" active-class="active">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14,2 14,8 20,8"/></svg>
            <span>Routes</span>
            <span class="nav-count">{{ routeCount }}</span>
          </NuxtLink>
          <NuxtLink :to="`/project/${currentProject._id}/settings`" class="nav-item" active-class="active">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
            <span>Settings</span>
          </NuxtLink>

          <div class="nav-divider" />
          <div class="nav-section-label">MOCK URL</div>
          <div class="nav-mock-url">
            <span class="mock-url-text">{{ mockBaseUrl }}</span>
            <button class="copy-btn" @click="copyMockUrl" :title="copied ? 'Copied!' : 'Copy base URL'">
              <svg v-if="!copied" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
              <svg v-else width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="color:var(--ph-green)"><polyline points="20,6 9,17 4,12"/></svg>
            </button>
          </div>
        </template>
      </nav>

      <div class="sidebar-footer">
        <a href="https://github.com" target="_blank" class="footer-link">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.477 2 2 6.477 2 12c0 4.42 2.865 8.17 6.839 9.49.5.09.682-.217.682-.482 0-.237-.009-.868-.014-1.703-2.782.604-3.369-1.34-3.369-1.34-.454-1.156-1.11-1.463-1.11-1.463-.908-.62.069-.608.069-.608 1.003.07 1.531 1.03 1.531 1.03.892 1.529 2.341 1.087 2.91.832.09-.647.35-1.087.636-1.337-2.22-.253-4.555-1.11-4.555-4.943 0-1.091.39-1.984 1.03-2.682-.103-.254-.447-1.27.097-2.646 0 0 .84-.269 2.75 1.025A9.578 9.578 0 0 1 12 6.836c.85.004 1.705.114 2.504.336 1.909-1.294 2.748-1.025 2.748-1.025.546 1.376.202 2.394.1 2.646.64.699 1.026 1.591 1.026 2.682 0 3.841-2.337 4.687-4.565 4.935.359.309.678.919.678 1.852 0 1.336-.012 2.415-.012 2.741 0 .267.18.578.688.48C19.138 20.167 22 16.418 22 12c0-5.523-4.477-10-10-10z"/></svg>
          GitHub
        </a>
        <span class="footer-dot">·</span>
        <span class="footer-brand">Stubstitute</span>
      </div>
    </aside>

    <!-- Main content -->
    <main class="main-content">
      <slot />
    </main>
  </div>
</template>

<script setup lang="ts">
import { useProjectStore } from '~/stores/project'
import { useClipboard } from '@vueuse/core'

const store = useProjectStore()
const route = useRoute()

const currentProject = computed(() => store.currentProject)
const routeCount = computed(() => store.routes.length)

const mockBaseUrl = computed(() => {
  if (!currentProject.value) return ''
  const base = typeof window !== 'undefined' ? window.location.origin : ''
  return `${base}/api/mock/${currentProject.value.slug}`
})

const { copy, copied } = useClipboard()
function copyMockUrl() {
  copy(mockBaseUrl.value)
}

// Auto-load project when on project route
watch(() => route.params.id, async (id) => {
  if (id && typeof id === 'string') {
    await store.loadProject(id)
    await store.loadRoutes(id)
  } else {
    store.currentProject = null
    store.routes = []
  }
}, { immediate: true })
</script>

<style scoped>
.app-shell {
  display: flex;
  height: 100vh;
  overflow: hidden;
  background: var(--bg-void);
}

.sidebar {
  width: var(--sidebar-w);
  min-width: var(--sidebar-w);
  height: 100vh;
  background: var(--bg-base);
  border-right: 1px solid var(--border-dim);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.sidebar-header {
  padding: 18px 16px 12px;
  border-bottom: 1px solid var(--border-dim);
  display: flex;
  align-items: baseline;
  gap: 8px;
}

.logo-link {
  text-decoration: none;
  display: flex;
  align-items: baseline;
  gap: 1px;
}

.logo-bracket {
  font-family: var(--font-mono);
  font-size: 16px;
  color: var(--text-dim);
  font-weight: 300;
}

.logo-text {
  font-family: var(--font-mono);
  font-size: 15px;
  font-weight: 700;
  color: var(--ph-green);
  letter-spacing: -0.03em;
}

.logo-accent {
  font-family: var(--font-mono);
  font-size: 15px;
  font-weight: 400;
  color: var(--text-secondary);
}

.logo-version {
  font-family: var(--font-mono);
  font-size: 9px;
  color: var(--text-dim);
  margin-left: auto;
}

.sidebar-nav {
  flex: 1;
  overflow-y: auto;
  padding: 12px 8px;
}

.nav-section-label {
  font-family: var(--font-mono);
  font-size: 9px;
  font-weight: 600;
  letter-spacing: 0.12em;
  color: var(--text-dim);
  padding: 8px 8px 4px;
  text-transform: uppercase;
}

.nav-project-name {
  color: var(--ph-cyan);
  text-transform: none;
  font-size: 10px;
  letter-spacing: 0;
  font-weight: 500;
}

.nav-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 8px;
  border-radius: var(--radius-md);
  color: var(--text-secondary);
  text-decoration: none;
  font-size: 13px;
  font-family: var(--font-ui);
  font-weight: 400;
  transition: all 0.12s;
  cursor: pointer;
}

.nav-item:hover {
  color: var(--text-primary);
  background: var(--bg-hover);
}

.nav-item.active {
  color: var(--ph-green);
  background: var(--ph-green-glow);
}

.nav-item.active svg { color: var(--ph-green); }

.nav-count {
  margin-left: auto;
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--text-dim);
  background: var(--bg-elevated);
  padding: 1px 5px;
  border-radius: 10px;
}

.nav-divider {
  height: 1px;
  background: var(--border-dim);
  margin: 8px 8px;
}

.nav-mock-url {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 8px;
  background: var(--bg-surface);
  border: 1px solid var(--border-dim);
  border-radius: var(--radius-md);
  margin: 0 0 4px;
  overflow: hidden;
}

.mock-url-text {
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--ph-cyan-dim);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  flex: 1;
}

.copy-btn {
  background: none;
  border: none;
  cursor: pointer;
  color: var(--text-dim);
  display: flex;
  align-items: center;
  padding: 2px;
  border-radius: 3px;
  flex-shrink: 0;
  transition: color 0.1s;
}
.copy-btn:hover { color: var(--text-primary); }

.sidebar-footer {
  padding: 10px 14px;
  border-top: 1px solid var(--border-dim);
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  color: var(--text-dim);
}

.footer-link {
  display: flex;
  align-items: center;
  gap: 4px;
  color: var(--text-dim);
  text-decoration: none;
  font-family: var(--font-mono);
  font-size: 11px;
}
.footer-link:hover { color: var(--text-secondary); }

.footer-dot { color: var(--border-bright); }

.footer-brand {
  font-family: var(--font-mono);
  font-size: 11px;
  margin-left: auto;
}

.main-content {
  flex: 1;
  overflow-y: auto;
  overflow-x: hidden;
}
</style>
