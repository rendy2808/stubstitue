import mongoose from 'mongoose'

const LoadTestConfigSchema = new mongoose.Schema({
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', default: null, index: true },
  name: { type: String, required: true },
  targetUrl: { type: String, required: true },
  method: { type: String, enum: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'], default: 'GET' },
  headers: { type: String, default: '' },
  body: { type: String, default: '' },
  rps: { type: Number, default: null },
  duration: { type: String, default: '' },
  vus: { type: Number, default: null },
  useAI: { type: Boolean, default: false },
  aiModel: { type: String, default: '' },
  serverSpec: { type: String, default: '' },
  lastResult: { type: mongoose.Schema.Types.Mixed, default: null },
  aiAnalysis: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
})

LoadTestConfigSchema.pre('save' as any, function (this: any, next: () => void) {
  this.updatedAt = new Date()
  next()
})

export const LoadTestConfig = mongoose.models.LoadTestConfig || mongoose.model('LoadTestConfig', LoadTestConfigSchema)
