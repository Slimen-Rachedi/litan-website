import mongoose from 'mongoose';

/**
 * Journal des événements métier (bus d'événements, A3-04).
 * Chaque action importante publie un événement : il est conservé ici
 * (traçabilité) puis transmis aux abonnés (notifications, e-mails...).
 */
const eventLogSchema = new mongoose.Schema(
  {
    type: { type: String, required: true, index: true }, // ex. "offer.submitted"
    actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    actorName: String,
    target: {
      kind: String, // user, offer, publication, team, news, event...
      id: String,
      label: String
    },
    data: mongoose.Schema.Types.Mixed
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

eventLogSchema.index({ createdAt: -1 });

export default mongoose.model('EventLog', eventLogSchema);
