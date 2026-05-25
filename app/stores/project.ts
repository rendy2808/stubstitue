import { defineStore } from 'pinia'

export const useProjectStore = defineStore('project', () => {
  const projects = ref<any[]>([])
  const currentProject = ref<any>(null)
  const routes = ref<any[]>([])
  const loading = ref(false)

  async function loadProjects() {
    loading.value = true
    try {
      projects.value = await $fetch('/api/projects')
    } finally {
      loading.value = false
    }
  }

  async function loadProject(id: string) {
    try {
      currentProject.value = await $fetch(`/api/projects/${id}`)
    } catch {
      currentProject.value = null
    }
  }

  async function loadRoutes(projectId: string) {
    try {
      routes.value = await $fetch('/api/routes', { query: { projectId } })
    } catch {
      routes.value = []
    }
  }

  async function createProject(data: any) {
    const project = await $fetch('/api/projects', { method: 'POST', body: data })
    projects.value.unshift(project)
    return project
  }

  async function deleteProject(id: string) {
    await $fetch(`/api/projects/${id}`, { method: 'DELETE' })
    projects.value = projects.value.filter((p: any) => p._id !== id)
    if (currentProject.value?._id === id) currentProject.value = null
  }

  async function createRoute(data: any) {
    const route = await $fetch('/api/routes', { method: 'POST', body: data })
    routes.value.unshift(route)
    return route
  }

  async function updateRoute(id: string, data: any) {
    const updated = await $fetch(`/api/routes/${id}`, { method: 'PUT', body: data })
    const idx = routes.value.findIndex((r: any) => r._id === id)
    if (idx !== -1) routes.value[idx] = updated
    return updated
  }

  async function deleteRoute(id: string) {
    await $fetch(`/api/routes/${id}`, { method: 'DELETE' })
    routes.value = routes.value.filter((r: any) => r._id !== id)
  }

  return {
    projects, currentProject, routes, loading,
    loadProjects, loadProject, loadRoutes,
    createProject, deleteProject,
    createRoute, updateRoute, deleteRoute,
  }
})
