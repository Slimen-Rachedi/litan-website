import mongoose from 'mongoose';

export const PUB_TYPES = ['article', 'conference', 'chapter', 'book', 'thesis', 'report', 'preprint', 'other'];

const authorSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null }
  },
  { _id: false }
);

const publicationSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    authors: [authorSchema],
    // Équipes déduites automatiquement des auteurs membres (modifiable)
    teams: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Team' }],
    year: { type: Number, required: true },
    type: { type: String, enum: PUB_TYPES, default: 'article' },
    venue: String, // revue, conférence, éditeur...
    volume: String,
    issue: String,
    pages: String,
    publisher: String,
    doi: { type: String, lowercase: true, trim: true },
    url: String,
    abstract: String,
    keywords: [String],
    source: { type: String, enum: ['manual', 'doi', 'orcid'], default: 'manual' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    hidden: { type: Boolean, default: false } // masquée par la direction
  },
  { timestamps: true }
);

publicationSchema.index({ doi: 1 }, { unique: true, partialFilterExpression: { doi: { $type: 'string' } } });
publicationSchema.index({ title: 'text', 'authors.name': 'text', venue: 'text', keywords: 'text' });
publicationSchema.index({ year: -1 });

export default mongoose.model('Publication', publicationSchema);
