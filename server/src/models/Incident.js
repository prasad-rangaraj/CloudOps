import mongoose from 'mongoose';

export const INCIDENT_CATEGORIES = [
  'backend',
  'frontend',
  'database',
  'infrastructure',
  'deployment',
  'security',
  'network',
];

export const INCIDENT_ENVIRONMENTS = [
  'development',
  'testing',
  'staging',
  'production',
];

export const INCIDENT_PRIORITIES = ['critical', 'high', 'medium', 'low'];
export const INCIDENT_STATUSES = ['open', 'in_progress', 'resolved'];
export const PRIORITY_RANK_MAP = { critical: 4, high: 3, medium: 2, low: 1 };

const attachmentSchema = new mongoose.Schema(
  {
    filename: { type: String, required: true },
    originalName: { type: String, required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
    url: { type: String, required: true },
  },
  { _id: true }
);

const incidentSchema = new mongoose.Schema(
  {
    incidentNumber: {
      type: String,
      required: true,
    },
    workspaceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Workspace',
      required: true,
    },
    title: {
      type: String,
      required: [true, 'Incident title is required'],
      trim: true,
      minlength: 3,
      maxlength: 200,
    },
    description: {
      type: String,
      required: [true, 'Incident description is required'],
      trim: true,
      maxlength: 5000,
    },
    category: {
      type: String,
      enum: INCIDENT_CATEGORIES,
      required: true,
    },
    environment: {
      type: String,
      enum: INCIDENT_ENVIRONMENTS,
      default: 'production',
    },
    priority: {
      type: String,
      enum: INCIDENT_PRIORITIES,
      required: true,
      default: 'medium',
    },
    priorityRank: {
      type: Number,
      default: 2,
    },
    status: {
      type: String,
      enum: INCIDENT_STATUSES,
      default: 'open',
    },
    reporterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    assigneeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    dueDate: {
      type: Date,
      default: null,
    },
    resolution: {
      type: String,
      trim: true,
      maxlength: 3000,
      default: null,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    attachments: [attachmentSchema],
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret) => {
        delete ret.__v;
        return ret;
      },
    },
  }
);

incidentSchema.pre('validate', function syncPriorityRank(next) {
  this.priorityRank = PRIORITY_RANK_MAP[this.priority] || 2;
  next();
});

incidentSchema.index({ workspaceId: 1, incidentNumber: 1 }, { unique: true });
incidentSchema.index({ workspaceId: 1, status: 1, priority: 1, createdAt: -1 });
incidentSchema.index({ workspaceId: 1, priorityRank: -1, createdAt: -1 });
incidentSchema.index({ workspaceId: 1, dueDate: 1 });
incidentSchema.index({ workspaceId: 1, assigneeId: 1 });
incidentSchema.index({ workspaceId: 1, reporterId: 1 });

const Incident = mongoose.model('Incident', incidentSchema);
export default Incident;
