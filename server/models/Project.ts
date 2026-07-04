import mongoose from 'mongoose'

const ProjectSchema = new mongoose.Schema({
  name: { type: String, required: true },
  slug: { type: String, required: true, unique: true },
  description: { type: String, default: '' },
  baseUrl: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
})

ProjectSchema.pre('save', function (this: any) {
  this.updatedAt = new Date()
})

export const Project = mongoose.models.Project || mongoose.model('Project', ProjectSchema)
