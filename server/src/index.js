import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import path from 'path';
import fs from 'fs';
import { connectDB } from './config/db.js';
import { optionalAuth } from './middleware/auth.js';
import authRoutes from './routes/auth.js';
import userRoutes, { adminUsers } from './routes/users.js';
import teamRoutes from './routes/teams.js';
import publicationRoutes from './routes/publications.js';
import offerRoutes, { expireOffers } from './routes/offers.js';
import miscRoutes from './routes/misc.js';
import { newsRouter, eventsRouter, projectsRouter, equipmentRouter, linksRouter } from './routes/content.js';
import notificationRoutes, { eventsLog } from './routes/notifications.js';
import { registerNotificationSubscribers } from './notifications/service.js';

if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET manquant : copiez .env.example vers .env et complétez-le.');
  process.exit(1);
}

const app = express();
app.set('trust proxy', 1);
// CSP adaptée : Google Sign-In, Google Fonts, photos de profil Google, cartes intégrées
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", 'https://accounts.google.com/gsi/client'],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com', 'https://accounts.google.com/gsi/style'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com'],
        imgSrc: ["'self'", 'data:', 'https:'],
        frameSrc: ['https://accounts.google.com/gsi/', 'https://www.google.com', 'https://www.openstreetmap.org'],
        connectSrc: ["'self'", 'https://accounts.google.com/gsi/']
      }
    }
  })
);
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173', credentials: true }));
app.use(express.json({ limit: '2mb' }));
app.use(cookieParser());

// Seules les images sont publiques ; les CV des candidats passent par une route protégée
app.use('/uploads/images', express.static(path.resolve('uploads/images'), { maxAge: '7d' }));

app.use('/api', optionalAuth);
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/admin/users', adminUsers);
app.use('/api/teams', teamRoutes);
app.use('/api/publications', publicationRoutes);
app.use('/api/offers', offerRoutes);
app.use('/api/news', newsRouter);
app.use('/api/events', eventsRouter);
app.use('/api/projects', projectsRouter);
app.use('/api/equipment', equipmentRouter);
app.use('/api/links', linksRouter);
app.use('/api/notifications', notificationRoutes);
app.use('/api/admin/events', eventsLog);
app.use('/api', miscRoutes);

app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.use('/api', (_req, res) => res.status(404).json({ message: 'Route API inconnue' }));

// En production, Express sert aussi le frontend compilé (client/dist)
const clientDist = path.resolve('../client/dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (_req, res) => res.sendFile(path.join(clientDist, 'index.html')));
}

// Gestion centralisée des erreurs
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  if (err.name === 'ValidationError' || err.name === 'CastError') return res.status(400).json({ message: err.message });
  if (err.name === 'MulterError' || /Format|CV doit/.test(err.message)) return res.status(400).json({ message: err.message });
  if (err.status) return res.status(err.status).json({ message: err.message });
  console.error(err);
  res.status(500).json({ message: 'Erreur interne du serveur' });
});

// Abonnés du bus d'événements (notifications internes et e-mails)
registerNotificationSubscribers();

const PORT = process.env.PORT || 5000;
connectDB(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/litan')
  .then(() => {
    expireOffers();
    setInterval(expireOffers, 60 * 60 * 1000); // vérification horaire des échéances
    app.listen(PORT, () => console.log(`[api] LITAN en écoute sur http://localhost:${PORT}`));
  })
  .catch((e) => {
    console.error('Connexion MongoDB impossible :', e.message);
    process.exit(1);
  });
