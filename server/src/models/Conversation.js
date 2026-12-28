import mongoose from 'mongoose';

const conversationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      default: 'New chat',
      maxlength: [100, 'Conversation title must be under 100 characters.'],
    },
    lastMessageAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

conversationSchema.index({ userId: 1, lastMessageAt: -1 });

conversationSchema.methods.toPublicJSON = function toPublicJSON() {
  return {
    id: String(this._id),
    userId: String(this.userId),
    title: this.title,
    createdAt: this.createdAt,
    updatedAt: this.lastMessageAt || this.updatedAt,
  };
};

export function generateConversationTitle(text) {
  const cleaned = (text || '')
    .replace(/\[Attached file:[^\]]+\]\s*/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return 'New chat';
  return cleaned.length > 48 ? `${cleaned.slice(0, 48).trim()}…` : cleaned;
}

export const Conversation =
  mongoose.models.Conversation ||
  mongoose.model('Conversation', conversationSchema);
