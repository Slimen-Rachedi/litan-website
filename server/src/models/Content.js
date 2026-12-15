/**
 * Contenus éditoriaux : actualités, événements, projets, équipements, liens, réglages, messages.
 */
import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;

// ---------- Actualités ----------
const newsSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    title_en: String,
    summary: String,
    summary_en: String,
    content: String,
    content_en: String,
    image: String,
    team: { type: ObjectId, ref: 'Team', default: null },
    author: { type: ObjectId, ref: 'User' },
    published: { type: Boolean, default: true },
    date: { type: Date, default: Date.now }
  },
  { timestamps: true }
);
newsSchema.index({ title: 'text', content: 'text', summary: 'text' });
export const News = mongoose.model('News', newsSchema);

// ---------- Événements (séminaires, workshops, soutenances...) ----------
const eventSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    title_en: String,
    type: { type: String, enum: ['seminar', 'workshop', 'defense', 'conference', 'other'], default: 'seminar' },
    start: { type: Date, required: true },
    end: Date,
    location: String,
    speaker: String,
    description: String,
    description_en: String,
    team: { type: ObjectId, ref: 'Team', default: null },
    author: { type: ObjectId, ref: 'User' }
  },
  { timestamps: true }
);
eventSchema.index({ title: 'text', description: 'text', speaker: 'text' });
export const Event = mongoose.model('Event', eventSchema);

// ---------- Projets de recherche ----------
const projectSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    title_en: String,
    acronym: String,
    summary: String,
    summary_en: String,
    description: String,
    description_en: String,
    team: { type: ObjectId, ref: 'Team', default: null },
    members: [{ type: ObjectId, ref: 'User' }],
    partners: [String],
    funding: String,
    startDate: Date,
    endDate: Date,
    status: { type: String, enum: ['ongoing', 'done', 'planned'], default: 'ongoing' },
    image: String,
    url: String,
    author: { type: ObjectId, ref: 'User' }
  },
  { timestamps: true }
);
projectSchema.index({ title: 'text', summary: 'text', description: 'text' });
export const Project = mongoose.model('Project', projectSchema);

// ---------- Équipements et plateformes ----------
const equipmentSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    name_en: String,
    category: { type: String, enum: ['robot', 'drone', 'computing', 'iot', 'sensor', 'software', 'other'], default: 'other' },
    description: String,
    description_en: String,
    specs: [{ key: String, value: String, _id: false }],
    photos: [String],
    team: { type: ObjectId, ref: 'Team', default: null },
    location: String,
    quantity: { type: Number, default: 1 },
    reservable: { type: Boolean, default: true },
    // Lien direct vers le futur système de réservation (prioritaire sur RESERVATION_BASE_URL)
    reservationUrl: String,
    author: { type: ObjectId, ref: 'User' }
  },
  { timestamps: true }
);
equipmentSchema.index({ name: 'text', description: 'text' });
export const Equipment = mongoose.model('Equipment', equipmentSchema);

// ---------- Liens utiles ----------
const linkSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    title_en: String,
    url: { type: String, required: true },
    description: String,
    description_en: String,
    category: { type: String, default: 'Général' },
    visibility: { type: String, enum: ['public', 'internal'], default: 'public' },
    order: { type: Number, default: 0 }
  },
  { timestamps: true }
);
export const Link = mongoose.model('Link', linkSchema);

// ---------- Réglages du site (document unique) ----------
const settingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'main', unique: true },
    labName: { type: String, default: "Laboratoire d'Informatique et des Technologies Avancées du Numérique" },
    labName_en: String,
    acronym: { type: String, default: 'LITAN' },
    tagline: String,
    tagline_en: String,
    about: String,
    about_en: String,
    mission: String,
    mission_en: String,
    directorName: String,
    address: String,
    email: String,
    phone: String,
    mapEmbedUrl: String,
    social: { linkedin: String, twitter: String, youtube: String, facebook: String }
  },
  { timestamps: true }
);
export const Settings = mongoose.model('Settings', settingsSchema);

// ---------- Messages du formulaire de contact ----------
const contactSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true },
    subject: String,
    message: { type: String, required: true },
    read: { type: Boolean, default: false }
  },
  { timestamps: true }
);
export const ContactMessage = mongoose.model('ContactMessage', contactSchema);
