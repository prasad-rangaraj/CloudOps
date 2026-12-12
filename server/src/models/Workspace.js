import mongoose from 'mongoose';

const workspaceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Workspace name is required'],
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    logo: {
      type: String,
      default: null,
    },
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    incidentSeq: {
      type: Number,
      default: 0,
    },
    settings: {
      allowEngineersViewAll: { type: Boolean, default: true },
      allowViewersViewAll: { type: Boolean, default: true },
      allowViewersComment: { type: Boolean, default: true },
      defaultPriority: {
        type: String,
        enum: ['critical', 'high', 'medium', 'low'],
        default: 'medium',
      },
      defaultEnvironment: {
        type: String,
        enum: ['development', 'testing', 'staging', 'production'],
        default: 'production',
      },
    },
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

const Workspace = mongoose.model('Workspace', workspaceSchema);
export default Workspace;
