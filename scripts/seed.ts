import mongoose from 'mongoose'
import * as dotenv from 'dotenv'

dotenv.config()

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/stubstitute'

// ── Schemas (inline so we don't depend on Nuxt runtime) ────────────────────

const HeaderSchema = new mongoose.Schema({ key: String, value: String, enabled: { type: Boolean, default: true } }, { _id: false })
const ParamSchema  = new mongoose.Schema({ key: String, value: String, description: String, required: { type: Boolean, default: false }, enabled: { type: Boolean, default: true } }, { _id: false })
const ResponseSchema = new mongoose.Schema({
  statusCode: { type: Number, default: 200 },
  headers: [HeaderSchema],
  body: { type: String, default: '{}' },
  contentType: { type: String, default: 'application/json' },
  delay: { type: Number, default: 0 },
  isActive: { type: Boolean, default: true },
  label: { type: String, default: 'Default' },
})
const LoadTestSchema = new mongoose.Schema({
  enabled: { type: Boolean, default: false },
  errorRate: { type: Number, default: 0 },
  minDelay: { type: Number, default: 0 },
  maxDelay: { type: Number, default: 0 },
  timeoutAfter: { type: Number, default: 0 },
  rateLimitCount: { type: Number, default: 0 },
  rateLimitWindow: { type: Number, default: 60 },
}, { _id: false })

const ProjectSchema = new mongoose.Schema({
  name: String, slug: String, description: String, baseUrl: String,
  createdAt: { type: Date, default: Date.now }, updatedAt: { type: Date, default: Date.now },
})
const RouteSchema = new mongoose.Schema({
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project' },
  name: String, method: String, path: String, description: String,
  queryParams: [ParamSchema], requestHeaders: [HeaderSchema],
  bodySchema: String, acceptsFiles: { type: Boolean, default: false },
  responses: [ResponseSchema],
  activeResponseId: { type: mongoose.Schema.Types.ObjectId, default: null },
  loadTest: { type: LoadTestSchema, default: () => ({}) },
  isActive: { type: Boolean, default: true },
  hitCount: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now }, updatedAt: { type: Date, default: Date.now },
})

const Project = mongoose.model('Project', ProjectSchema)
const Route   = mongoose.model('Route',   RouteSchema)

// ── Seed data ──────────────────────────────────────────────────────────────

const projects = [
  {
    name: 'E-Commerce API',
    slug: 'ecommerce-api',
    description: 'Mock endpoints for a typical online store — products, cart, orders, payments.',
  },
  {
    name: 'Auth Service',
    slug: 'auth-service',
    description: 'JWT login, token refresh, user profile and 2FA flows.',
  },
  {
    name: 'Notification Hub',
    slug: 'notification-hub',
    description: 'Push / email / SMS dispatch with delivery status webhooks.',
  },
]

function makeRoutes(projectId: mongoose.Types.ObjectId) {
  const slug = (projectId as any).__slug as string

  if (slug === 'ecommerce-api') return [
    {
      projectId,
      name: 'List Products',
      method: 'GET',
      path: '/products',
      description: 'Paginated product catalogue with optional category filter',
      queryParams: [
        { key: 'page',     value: '1',    description: 'Page number',        required: false, enabled: true },
        { key: 'limit',    value: '20',   description: 'Items per page',      required: false, enabled: true },
        { key: 'category', value: '',     description: 'Filter by category',  required: false, enabled: true },
      ],
      requestHeaders: [
        { key: 'Accept', value: 'application/json', enabled: true },
      ],
      responses: [
        {
          label: '200 OK', statusCode: 200, contentType: 'application/json', delay: 80,
          body: JSON.stringify({
            data: [
              { id: 'prod_001', name: 'Wireless Headphones', price: 79.99, category: 'electronics', stock: 142 },
              { id: 'prod_002', name: 'Running Shoes',        price: 129.00, category: 'footwear',    stock: 34  },
              { id: 'prod_003', name: 'Coffee Grinder',       price: 49.50, category: 'kitchen',     stock: 8   },
            ],
            meta: { page: 1, limit: 20, total: 3 },
          }, null, 2),
        },
        {
          label: '500 Error', statusCode: 500, contentType: 'application/json', delay: 0,
          body: JSON.stringify({ error: 'Internal Server Error', message: 'Database connection failed' }, null, 2),
        },
      ],
      hitCount: 14,
    },
    {
      projectId,
      name: 'Get Product',
      method: 'GET',
      path: '/products/:id',
      description: 'Single product by ID',
      queryParams: [],
      requestHeaders: [],
      responses: [
        {
          label: '200 Found', statusCode: 200, contentType: 'application/json', delay: 40,
          body: JSON.stringify({ id: 'prod_001', name: 'Wireless Headphones', price: 79.99, category: 'electronics', stock: 142, description: 'Over-ear noise-cancelling headphones with 30h battery.', images: ['https://example.com/img/prod_001_a.jpg'] }, null, 2),
        },
        {
          label: '404 Not Found', statusCode: 404, contentType: 'application/json', delay: 0,
          body: JSON.stringify({ error: 'Not Found', message: 'Product not found' }, null, 2),
        },
      ],
      hitCount: 7,
    },
    {
      projectId,
      name: 'Create Order',
      method: 'POST',
      path: '/orders',
      description: 'Place a new order',
      bodySchema: JSON.stringify({
        type: 'object',
        required: ['items', 'shippingAddress'],
        properties: {
          items: { type: 'array', items: { type: 'object', properties: { productId: { type: 'string' }, quantity: { type: 'integer' } } } },
          shippingAddress: { type: 'string' },
          couponCode: { type: 'string' },
        },
      }, null, 2),
      responses: [
        {
          label: '201 Created', statusCode: 201, contentType: 'application/json', delay: 200,
          body: JSON.stringify({ orderId: 'ord_9f3a1b', status: 'confirmed', total: 209.99, estimatedDelivery: '2026-05-28' }, null, 2),
        },
        {
          label: '422 Validation', statusCode: 422, contentType: 'application/json', delay: 0,
          body: JSON.stringify({ error: 'Unprocessable Entity', fields: { items: 'At least one item is required' } }, null, 2),
        },
      ],
      hitCount: 3,
    },
    {
      projectId,
      name: 'Get Order',
      method: 'GET',
      path: '/orders/:id',
      description: 'Fetch order status and line items',
      responses: [
        {
          label: '200 OK', statusCode: 200, contentType: 'application/json', delay: 60,
          body: JSON.stringify({ orderId: 'ord_9f3a1b', status: 'shipped', items: [{ productId: 'prod_001', quantity: 2, unitPrice: 79.99 }], total: 159.98, trackingNumber: 'TRK-8823991' }, null, 2),
        },
        {
          label: '404 Not Found', statusCode: 404, contentType: 'application/json', delay: 0,
          body: JSON.stringify({ error: 'Not Found', message: 'Order not found' }, null, 2),
        },
      ],
      hitCount: 2,
    },
    {
      projectId,
      name: 'Checkout (Load Test)',
      method: 'POST',
      path: '/checkout',
      description: 'Payment processing — load test enabled to simulate real-world pressure',
      loadTest: { enabled: true, errorRate: 10, minDelay: 300, maxDelay: 1200, timeoutAfter: 0, rateLimitCount: 5, rateLimitWindow: 10 },
      responses: [
        {
          label: 'Payment OK', statusCode: 200, contentType: 'application/json', delay: 0,
          body: JSON.stringify({ success: true, transactionId: 'txn_7b2c9e', amount: 209.99, currency: 'USD' }, null, 2),
          headers: [{ key: 'X-Transaction-Id', value: 'txn_7b2c9e', enabled: true }],
        },
        {
          label: 'Card Declined', statusCode: 402, contentType: 'application/json', delay: 0,
          body: JSON.stringify({ error: 'Payment Required', reason: 'card_declined', message: 'Your card was declined.' }, null, 2),
        },
      ],
      hitCount: 91,
    },
    {
      projectId,
      name: 'Upload Product Image',
      method: 'POST',
      path: '/products/:id/images',
      description: 'Attach images to a product (multipart/form-data)',
      acceptsFiles: true,
      responses: [
        {
          label: '201 Uploaded', statusCode: 201, contentType: 'application/json', delay: 500,
          body: JSON.stringify({ imageUrl: 'https://cdn.example.com/products/prod_001_new.jpg', width: 1200, height: 900 }, null, 2),
        },
        {
          label: '413 Too Large', statusCode: 413, contentType: 'application/json', delay: 0,
          body: JSON.stringify({ error: 'Payload Too Large', maxSizeMB: 5 }, null, 2),
        },
      ],
      hitCount: 0,
    },
  ]

  if (slug === 'auth-service') return [
    {
      projectId,
      name: 'Login',
      method: 'POST',
      path: '/auth/login',
      description: 'Authenticate with email + password, returns JWT pair',
      bodySchema: JSON.stringify({ type: 'object', required: ['email', 'password'], properties: { email: { type: 'string', format: 'email' }, password: { type: 'string', minLength: 8 } } }, null, 2),
      responses: [
        {
          label: '200 Success', statusCode: 200, contentType: 'application/json', delay: 150,
          body: JSON.stringify({ accessToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.stub', refreshToken: 'rt_abc123xyz', expiresIn: 3600 }, null, 2),
          headers: [{ key: 'Set-Cookie', value: 'refresh_token=rt_abc123xyz; HttpOnly; Secure; SameSite=Strict', enabled: true }],
        },
        {
          label: '401 Bad Credentials', statusCode: 401, contentType: 'application/json', delay: 300,
          body: JSON.stringify({ error: 'Unauthorized', message: 'Invalid email or password' }, null, 2),
        },
        {
          label: '429 Rate Limited', statusCode: 429, contentType: 'application/json', delay: 0,
          body: JSON.stringify({ error: 'Too Many Requests', retryAfter: 60, message: 'Too many login attempts, please wait.' }, null, 2),
        },
      ],
      hitCount: 55,
    },
    {
      projectId,
      name: 'Refresh Token',
      method: 'POST',
      path: '/auth/refresh',
      description: 'Exchange a refresh token for a new access token',
      responses: [
        {
          label: '200 OK', statusCode: 200, contentType: 'application/json', delay: 80,
          body: JSON.stringify({ accessToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.new-stub', expiresIn: 3600 }, null, 2),
        },
        {
          label: '401 Expired', statusCode: 401, contentType: 'application/json', delay: 0,
          body: JSON.stringify({ error: 'Unauthorized', message: 'Refresh token expired or invalid' }, null, 2),
        },
      ],
      hitCount: 22,
    },
    {
      projectId,
      name: 'Get Current User',
      method: 'GET',
      path: '/auth/me',
      description: 'Returns the authenticated user profile',
      requestHeaders: [
        { key: 'Authorization', value: 'Bearer <token>', enabled: true },
      ],
      responses: [
        {
          label: '200 OK', statusCode: 200, contentType: 'application/json', delay: 50,
          body: JSON.stringify({ id: 'usr_4f8c1a', email: 'jane@example.com', name: 'Jane Doe', role: 'admin', createdAt: '2025-01-15T08:00:00Z' }, null, 2),
        },
        {
          label: '401 Unauthorized', statusCode: 401, contentType: 'application/json', delay: 0,
          body: JSON.stringify({ error: 'Unauthorized', message: 'Invalid or missing token' }, null, 2),
        },
      ],
      hitCount: 18,
    },
    {
      projectId,
      name: 'Logout',
      method: 'POST',
      path: '/auth/logout',
      description: 'Revoke the current refresh token',
      responses: [
        { label: '204 No Content', statusCode: 204, contentType: 'application/json', delay: 40, body: '' },
      ],
      hitCount: 9,
    },
    {
      projectId,
      name: 'Verify 2FA (Load Test)',
      method: 'POST',
      path: '/auth/2fa/verify',
      description: 'TOTP code verification — load test simulates slow auth under traffic',
      loadTest: { enabled: true, errorRate: 5, minDelay: 100, maxDelay: 600, timeoutAfter: 0, rateLimitCount: 10, rateLimitWindow: 60 },
      responses: [
        {
          label: '200 Verified', statusCode: 200, contentType: 'application/json', delay: 0,
          body: JSON.stringify({ verified: true, accessToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.2fa-stub' }, null, 2),
        },
        {
          label: '400 Invalid Code', statusCode: 400, contentType: 'application/json', delay: 0,
          body: JSON.stringify({ error: 'Bad Request', message: 'Invalid or expired 2FA code' }, null, 2),
        },
      ],
      hitCount: 37,
    },
  ]

  if (slug === 'notification-hub') return [
    {
      projectId,
      name: 'Send Email',
      method: 'POST',
      path: '/notifications/email',
      description: 'Dispatch a transactional email',
      bodySchema: JSON.stringify({ type: 'object', required: ['to', 'subject', 'body'], properties: { to: { type: 'string' }, subject: { type: 'string' }, body: { type: 'string' }, templateId: { type: 'string' } } }, null, 2),
      responses: [
        {
          label: '202 Queued', statusCode: 202, contentType: 'application/json', delay: 120,
          body: JSON.stringify({ messageId: 'msg_e1a2b3', status: 'queued', estimatedDelivery: '~5s' }, null, 2),
        },
        {
          label: '400 Invalid Address', statusCode: 400, contentType: 'application/json', delay: 0,
          body: JSON.stringify({ error: 'Bad Request', field: 'to', message: 'Invalid email address' }, null, 2),
        },
      ],
      hitCount: 6,
    },
    {
      projectId,
      name: 'Send Push Notification',
      method: 'POST',
      path: '/notifications/push',
      description: 'Send a push notification to a device token',
      bodySchema: JSON.stringify({ type: 'object', required: ['deviceToken', 'title', 'body'], properties: { deviceToken: { type: 'string' }, title: { type: 'string' }, body: { type: 'string' }, data: { type: 'object' } } }, null, 2),
      responses: [
        {
          label: '202 Sent', statusCode: 202, contentType: 'application/json', delay: 80,
          body: JSON.stringify({ messageId: 'push_9z8y7x', status: 'sent', platform: 'fcm' }, null, 2),
        },
        {
          label: '410 Invalid Token', statusCode: 410, contentType: 'application/json', delay: 0,
          body: JSON.stringify({ error: 'Gone', message: 'Device token is no longer valid' }, null, 2),
        },
      ],
      hitCount: 4,
    },
    {
      projectId,
      name: 'Get Delivery Status',
      method: 'GET',
      path: '/notifications/:messageId/status',
      description: 'Poll the delivery status of any dispatched notification',
      responses: [
        {
          label: 'Delivered', statusCode: 200, contentType: 'application/json', delay: 60,
          body: JSON.stringify({ messageId: 'msg_e1a2b3', status: 'delivered', deliveredAt: '2026-05-23T10:42:00Z', openedAt: '2026-05-23T10:42:45Z' }, null, 2),
        },
        {
          label: 'Pending', statusCode: 200, contentType: 'application/json', delay: 60,
          body: JSON.stringify({ messageId: 'msg_e1a2b3', status: 'pending', queuedAt: '2026-05-23T10:41:58Z' }, null, 2),
        },
        {
          label: '404 Not Found', statusCode: 404, contentType: 'application/json', delay: 0,
          body: JSON.stringify({ error: 'Not Found', message: 'Message ID not found' }, null, 2),
        },
      ],
      hitCount: 11,
    },
    {
      projectId,
      name: 'Bulk Dispatch (Load Test)',
      method: 'POST',
      path: '/notifications/bulk',
      description: 'Send to multiple recipients — load test for throughput testing',
      acceptsFiles: false,
      loadTest: { enabled: true, errorRate: 15, minDelay: 500, maxDelay: 3000, timeoutAfter: 0, rateLimitCount: 3, rateLimitWindow: 60 },
      responses: [
        {
          label: '202 Accepted', statusCode: 202, contentType: 'application/json', delay: 0,
          body: JSON.stringify({ batchId: 'batch_f7e6d5', queued: 150, failed: 0, status: 'processing' }, null, 2),
        },
        {
          label: '503 Unavailable', statusCode: 503, contentType: 'application/json', delay: 0,
          body: JSON.stringify({ error: 'Service Unavailable', retryAfter: 30, message: 'Notification service is temporarily overloaded' }, null, 2),
          headers: [{ key: 'Retry-After', value: '30', enabled: true }],
        },
      ],
      hitCount: 28,
    },
  ]

  return []
}

// ── Run ────────────────────────────────────────────────────────────────────

async function seed() {
  await mongoose.connect(MONGODB_URI)
  console.log('Connected to MongoDB')

  // Clean existing seed data
  const existingSlugs = projects.map(p => p.slug)
  const existing = await Project.find({ slug: { $in: existingSlugs } })
  if (existing.length) {
    const ids = existing.map(p => p._id)
    await Route.deleteMany({ projectId: { $in: ids } })
    await Project.deleteMany({ _id: { $in: ids } })
    console.log(`Removed ${existing.length} existing seed project(s)`)
  }

  for (const pData of projects) {
    const project = await Project.create(pData)
    ;(project._id as any).__slug = pData.slug

    const routes = makeRoutes(project._id as mongoose.Types.ObjectId)
    // attach __slug for the factory
    routes.forEach(r => ((r.projectId as any).__slug = pData.slug))

    // strip __slug before insert
    const cleanRoutes = routes.map(r => {
      const { projectId, ...rest } = r
      return { ...rest, projectId: project._id }
    })

    await Route.insertMany(cleanRoutes)
    console.log(`✓ ${pData.name} — ${cleanRoutes.length} routes`)
  }

  console.log('\nSeed complete.')
  await mongoose.disconnect()
}

seed().catch(err => {
  console.error(err)
  process.exit(1)
})
