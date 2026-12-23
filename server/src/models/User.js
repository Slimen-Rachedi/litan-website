import mongoose from 'mongoose';

/**
 * Niveaux de visibilité d'un champ du profil :
 *  - public   : visible par tous les visiteurs
 *  - internal : visible uniquement par les membres connectés
 *  - private  : visible uniquement par la personne (et l'administration)
 */
export const VISIBILITY = ['public', 'internal', 'private'];

const visibilityField = (def = 'public') => ({ type: String, enum: VISIBILITY, default: def });

const workSchema = new mongoose.Schema(
  {
    kind: { type: String, enum: ['project', 'internship', 'supervision', 'teaching', 'other'], default: 'project' },
    title: { type: String, required: true, trim: true },
    description: String,
    status: { type: String, enum: ['done', 'ongoing'], default: 'ongoing' },
    startYear: Number,
    endYear: Number,
    visibility: visibilityField('public')
  },
  { _id: true }
);

const timelineSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    institution: String,
    startYear: Number,
    endYear: Number,
    description: String
  },
  { _id: true }
);

const userSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    firstName: { type: String, trim: true, default: '' },
    lastName: { type: String, trim: true, default: '' },

    // Authentification
    authProvider: { type: String, enum: ['google', 'local'], default: 'google' },
    googleId: String,
    passwordHash: { type: String, select: false },
    inviteToken: { type: String, select: false },
    inviteExpires: { type: Date, select: false },

    // Accès et rôles
    status: { type: String, enum: ['pending', 'active', 'rejected', 'disabled'], default: 'pending' },
    role: { type: String, enum: ['member', 'director', 'admin'], default: 'member' },
    memberType: { type: String, enum: ['permanent', 'associate'], default: 'permanent' },
    category: {
      type: String,
      enum: ['enseignant-chercheur', 'doctorant', 'enseignant', 'chercheur', 'professionnel', 'autre'],
      default: 'enseignant-chercheur'
    },
    team: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', default: null },
    requestMessage: String, // justification lors d'une demande d'accès

    // Profil
    photo: String,
    grade: String, // ex: MCA, Professeur, Doctorant 2e année
    grade_en: String,
    bio: String,
    bio_en: String,
    phone: String,
    office: String,
    researchAreas: [String],
    links: {
      orcid: String,
      scholar: String,
      researchgate: String,
      dblp: String,
      linkedin: String,
      website: String
    },
    education: [timelineSchema],
    experience: [timelineSchema],
    works: [workSchema],

    // Visibilité par champ (contrôlée par la personne)
    visibility: {
      email: visibilityField('internal'),
      phone: visibilityField('private'),
      office: visibilityField('internal'),
      bio: visibilityField('public'),
      photo: visibilityField('public'),
      researchAreas: visibilityField('public'),
      links: visibilityField('public'),
      education: visibilityField('public'),
      experience: visibilityField('public'),
      profile: visibilityField('public') // fiche entière : si "internal", absente de l'annuaire public
    },

    notifyByEmail: { type: Boolean, default: true }, // recevoir aussi les notifications par e-mail

    lastLogin: Date
  },
  { timestamps: true }
);

userSchema.virtual('fullName').get(function () {
  return `${this.firstName} ${this.lastName}`.trim();
});

userSchema.set('toJSON', {
  virtuals: true,
  transform(_doc, ret) {
    delete ret.passwordHash;
    delete ret.inviteToken;
    delete ret.inviteExpires;
    delete ret.__v;
    return ret;
  }
});

userSchema.index({ firstName: 'text', lastName: 'text', researchAreas: 'text', bio: 'text' });

export default mongoose.model('User', userSchema);
