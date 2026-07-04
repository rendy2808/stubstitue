import mongoose from 'mongoose'

const ManualTestSchema = new mongoose.Schema({
  repoPath: { type: String, required: true },
  branch: { type: String, required: true },
  baseBranch: { type: String, default: 'main' },
  aiModel: { type: String, default: '' },
  status: { type: String, enum: ['planning', 'running', 'completed', 'failed'], default: 'planning' },
  testPlan: { type: mongoose.Schema.Types.Mixed, default: null },
  testResults: { type: mongoose.Schema.Types.Mixed, default: null },
  analysis: { type: String, default: '' },
  securityAnalysis: { type: String, default: '' },
  queryAnalysis: { type: String, default: '' },
  markdownScript: { type: String, default: '' },
  diff: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
})

ManualTestSchema.pre('save', function (this: any) {
  this.updatedAt = new Date()
})

export const ManualTest = mongoose.models.ManualTest || mongoose.model('ManualTest', ManualTestSchema)
