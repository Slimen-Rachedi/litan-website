import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';

const ROOT = path.resolve('uploads');

function storageFor(sub) {
  const dir = path.join(ROOT, sub);
  fs.mkdirSync(dir, { recursive: true });
  return multer.diskStorage({
    destination: dir,
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`);
    }
  });
}

const imageFilter = (_req, file, cb) => {
  const ok = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.mimetype);
  cb(ok ? null : new Error('Format d’image non accepté (jpg, png, webp, gif)'), ok);
};

const pdfFilter = (_req, file, cb) => {
  const ok = file.mimetype === 'application/pdf';
  cb(ok ? null : new Error('Le CV doit être un fichier PDF'), ok);
};

// Images publiques (servies sous /uploads/images)
export const uploadImage = multer({ storage: storageFor('images'), fileFilter: imageFilter, limits: { fileSize: 5 * 1024 * 1024 } });

// CV des candidats (NON servis publiquement, accessibles via une route protégée)
export const uploadCV = multer({ storage: storageFor('applications'), fileFilter: pdfFilter, limits: { fileSize: 5 * 1024 * 1024 } });

export const APPLICATIONS_DIR = path.join(ROOT, 'applications');
