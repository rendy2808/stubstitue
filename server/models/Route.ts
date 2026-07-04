import mongoose from 'mongoose'

const HeaderSchema = new mongoose.Schema({
  key: String,
  value: String,
  enabled: { type: Boolean, default: true },
}, { _id: false })

const ParamSchema = new mongoose.Schema({
  key: String,
  value: String,
  description: String,
  required: { type: Boolean, default: false },
  enabled: { type: Boolean, default: true },
}, { _id: false })

const ResponseSchema = new mongoose.Schema({
  statusCode: { type: Number, default: 200 },
  headers: [HeaderSchema],
  body: { type: String, default: '{}' },
  contentType: { type: String, default: 'application/json' },
  delay: { type: Number, default: 0 },       // ms delay to simulate latency
  isActive: { type: Boolean, default: true },
  label: { type: String, default: 'Default' },
}, { _id: true })

const LoadTestSchema = new mongoose.Schema({
  enabled: { type: Boolean, default: false },
  errorRate: { type: Number, default: 0 },       // 0-100 %
  minDelay: { type: Number, default: 0 },         // ms
  maxDelay: { type: Number, default: 0 },         // ms
  timeoutAfter: { type: Number, default: 0 },     // ms, 0 = no timeout
  rateLimitCount: { type: Number, default: 0 },   // requests per window
  rateLimitWindow: { type: Number, default: 60 }, // seconds
}, { _id: false })

const RouteSchema = new mongoose.Schema({
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
  name: { type: String, required: true },
  method: { type: String, enum: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'HEAD'], default: 'GET' },
  path: { type: String, required: true },
  description: { type: String, default: '' },
  queryParams: [ParamSchema],
  requestHeaders: [HeaderSchema],
  bodySchema: { type: String, default: '' }, // JSON schema string
  acceptsFiles: { type: Boolean, default: false },
  responses: [ResponseSchema],
  activeResponseId: { type: mongoose.Schema.Types.ObjectId, default: null },
  loadTest: { type: LoadTestSchema, default: () => ({}) },
  isActive: { type: Boolean, default: true },
  hitCount: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
})

RouteSchema.pre('save' as any, function (this: any, next: () => void) {
  this.updatedAt = new Date()
  next()
})

export const Route = mongoose.models.Route || mongoose.model('Route', RouteSchema)
