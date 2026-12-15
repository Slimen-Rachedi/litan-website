import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;

const offerSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['internship', 'pfe', 'thesis', 'postdoc'], required: true },
    title: { type: String, required: true },
    title_en: String,
    description: { type: String, required: true },
    description_en: String,
    requirements: String,
    supervisor: { type: ObjectId, ref: 'User', required: true },
    coSupervisors: [String],
    contactEmail: String, // par défaut : e-mail de l'encadrant
    team: { type: ObjectId, ref: 'Team', required: true },
    duration: String,
    deadline: { type: Date, required: true },
    allowApplications: { type: Boolean, default: true },
    // pending -> approved / rejected ; expired est positionné automatiquement après l'échéance
    status: { type: String, enum: ['pending', 'approved', 'rejected', 'expired'], default: 'pending' },
    reviewedBy: { type: ObjectId, ref: 'User' },
    reviewNote: String,
    createdBy: { type: ObjectId, ref: 'User' }
  },
  { timestamps: true }
);
offerSchema.index({ title: 'text', description: 'text' });

export const Offer = mongoose.model('Offer', offerSchema);

const applicationSchema = new mongoose.Schema(
  {
    offer: { type: ObjectId, ref: 'Offer', required: true },
    name: { type: String, required: true },
    email: { type: String, required: true },
    message: String,
    cvFile: String, // chemin relatif dans uploads/applications (non public)
    status: { type: String, enum: ['new', 'seen', 'shortlisted', 'rejected'], default: 'new' }
  },
  { timestamps: true }
);

export const Application = mongoose.model('Application', applicationSchema);
