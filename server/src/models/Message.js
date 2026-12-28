import mongoose from 'mongoose';

const attachmentSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, maxlength: 160 },
    size: { type: Number, min: 0 },
  },
  { _id: false }
);

const messageSchema = new mongoose.Schema(
  {
    conversationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Conversation',
      required: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    role: {
      type: String,
      enum: ['user', 'assistant'],
      required: true,
    },
    content: {
      type: String,
      required: true,
      trim: true,
      maxlength: [20000, 'Message content exceeds maximum length.'],
    },
    attachment: {
      type: attachmentSchema,
      default: null,
    },
    model: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

messageSchema.index({ conversationId: 1, userId: 1, createdAt: 1 });

messageSchema.methods.toPublicJSON = function toPublicJSON() {
  return {
    id: String(this._id),
    conversationId: String(this.conversationId),
    role: this.role,
    content: this.content,
    attachment: this.attachment || null,
    model: this.model || null,
    timestamp: this.createdAt,
  };
};

export const Message =
  mongoose.models.Message || mongoose.model('Message', messageSchema);
