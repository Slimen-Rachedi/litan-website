import mongoose from 'mongoose';

const teamSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    name_en: String,
    acronym: { type: String, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true },
    summary: String,
    summary_en: String,
    axes: [String],
    axes_en: [String],
    image: String,
    leader: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    // Une équipe archivée n'apparaît plus publiquement (après fusion ou dissolution)
    active: { type: Boolean, default: true },
    mergedInto: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', default: null },
    order: { type: Number, default: 0 }
  },
  { timestamps: true }
);

teamSchema.index({ name: 'text', summary: 'text', axes: 'text' });

export default mongoose.model('Team', teamSchema);
