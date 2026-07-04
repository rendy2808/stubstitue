import { connectDB } from '../../../utils/mongodb'
import { Project } from '../../../models/Project'
import { Route } from '../../../models/Route'

// Per-project rate limit tracking (in-memory, resets on server restart)
const rateLimitMap = new Map<string, { count: number; windowStart: number }>()

export default defineEventHandler(async (event) => {
  await connectDB()

  const projectSlug = getRouterParam(event, 'projectSlug')
  const pathParts = getRouterParam(event, 'path') || ''
  const reqPath = '/' + pathParts
  const method = event.method.toUpperCase()

  const project = await (Project as any).findOne({ slug: projectSlug }).lean() as any
  if (!project) {
    setResponseStatus(event, 404)
    return { error: 'Project not found', slug: projectSlug }
  }

  const allRoutes = await (Route as any).find({ projectId: project._id, isActive: true }).lean() as any[]

  const matchedRoute = allRoutes.find((r: any) => {
    if (r.method !== method) return false
    return matchPath(r.path, reqPath)
  })

  if (!matchedRoute) {
    setResponseStatus(event, 404)
    return {
      error: 'No matching route found',
      projectSlug,
      method,
      path: reqPath,
      hint: 'Create a route in the Stubstitute dashboard',
    }
  }

  // Load test simulation
  const lt = matchedRoute.loadTest
  if (lt?.enabled) {
    if (lt.rateLimitCount > 0) {
      const key = `${matchedRoute._id}`
      const now = Date.now()
      const entry = rateLimitMap.get(key)

      if (!entry || now - entry.windowStart > lt.rateLimitWindow * 1000) {
        rateLimitMap.set(key, { count: 1, windowStart: now })
      } else {
        entry.count++
        if (entry.count > lt.rateLimitCount) {
          setResponseStatus(event, 429)
          setResponseHeader(event, 'Retry-After', Number(lt.rateLimitWindow))
          return { error: 'Too Many Requests', retryAfter: lt.rateLimitWindow }
        }
      }
    }

    if (lt.timeoutAfter > 0) {
      await delay(lt.timeoutAfter)
      setResponseStatus(event, 504)
      return { error: 'Gateway Timeout (simulated)' }
    }

    if (lt.errorRate > 0 && Math.random() * 100 < lt.errorRate) {
      setResponseStatus(event, 500)
      return { error: 'Internal Server Error (simulated by load test)', rate: lt.errorRate }
    }

    if (lt.maxDelay > 0) {
      const ms = lt.minDelay + Math.random() * (lt.maxDelay - lt.minDelay)
      await delay(ms)
    }
  }

  const responses = matchedRoute.responses || []
  let response = responses.find((r: any) => r._id?.toString() === matchedRoute.activeResponseId?.toString())
  if (!response) response = responses.find((r: any) => r.isActive)
  if (!response) response = responses[0]

  if (!response) {
    setResponseStatus(event, 500)
    return { error: 'No response configured for this route' }
  }

  if (response.delay > 0) await delay(response.delay)

  setResponseHeader(event, 'Content-Type', response.contentType || 'application/json')
  setResponseHeader(event, 'X-Stubstitute-Route', matchedRoute.name)
  setResponseHeader(event, 'X-Stubstitute-Hit', String((matchedRoute.hitCount || 0) + 1))

  if (response.headers?.length) {
    for (const h of response.headers) {
      if (h.enabled && h.key) setResponseHeader(event, h.key, h.value)
    }
  }

  setResponseStatus(event, response.statusCode || 200)

  ;(Route as any).findByIdAndUpdate(matchedRoute._id, { $inc: { hitCount: 1 } }).exec()

  const body = response.body || ''
  if ((response.contentType || '').includes('application/json')) {
    try { return JSON.parse(body) } catch { return body }
  }
  return body
})

function delay(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

function matchPath(routePath: string, reqPath: string): boolean {
  const a = routePath.replace(/\/+$/, '') || '/'
  const b = reqPath.replace(/\/+$/, '') || '/'
  if (a === b) return true
  const pattern = '^' + a.replace(/:([^/]+)/g, '([^/]+)') + '$'
  return new RegExp(pattern).test(b)
}
