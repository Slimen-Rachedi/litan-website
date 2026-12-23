/**
 * Canal e-mail des notifications.
 * Activé uniquement si SMTP_HOST est défini (ex. serveur SMTP de l'école).
 * Sans configuration, les notifications restent internes et rien n'est envoyé.
 */
import nodemailer from 'nodemailer';

let transporter = null;

export function mailEnabled() {
  return !!process.env.SMTP_HOST;
}

function getTransporter() {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: process.env.SMTP_SECURE === 'true',
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined
    });
  }
  return transporter;
}

export async function sendMail({ to, subject, text, link }) {
  if (!mailEnabled() || !to) return false;
  const url = link ? `${(process.env.CLIENT_URL || '').replace(/\/$/, '')}${link}` : null;
  await getTransporter().sendMail({
    from: process.env.SMTP_FROM || 'LITAN <no-reply@estin.dz>',
    to,
    subject: `[LITAN] ${subject}`,
    text: `${text || subject}${url ? `\n\nOuvrir : ${url}` : ''}\n\n— Site du laboratoire LITAN (message automatique)`
  });
  return true;
}
