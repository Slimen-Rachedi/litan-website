import mongoose from 'mongoose';

/** Notification interne destinée à un utilisateur (A3-05). */
const notificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, required: true }, // type d'événement à l'origine
    title: { type: String, required: true },
    message: String,
    link: String, // chemin interne du site, ex. "/espace/validation"
    read: { type: Boolean, default: false },
    emailSent: { type: Boolean, default: false }
  },
  { timestamps: true }
);

notificationSchema.index({ user: 1, read: 1, createdAt: -1 });

export default mongoose.model('Notification', notificationSchema);
