/**
 * Génération de PDF avec PDFKit :
 *  - CV d'un membre (2 modèles : "classic" et "modern", en français ou en anglais)
 *  - Rapport d'activité annuel du laboratoire
 */
import PDFDocument from 'pdfkit';
import path from 'path';
import fs from 'fs';

const L = {
  fr: {
    contact: 'Contact', bio: 'Présentation', areas: 'Domaines de recherche', education: 'Formation',
    experience: 'Expérience', works: 'Travaux', publications: 'Publications', links: 'Liens',
    team: 'Équipe', ongoing: 'en cours', done: 'terminé', present: 'présent', generated: 'Généré le',
    kinds: { project: 'Projet', internship: 'Stage', supervision: 'Encadrement', teaching: 'Enseignement', other: 'Autre' }
  },
  en: {
    contact: 'Contact', bio: 'About', areas: 'Research interests', education: 'Education',
    experience: 'Experience', works: 'Work', publications: 'Publications', links: 'Links',
    team: 'Team', ongoing: 'ongoing', done: 'completed', present: 'present', generated: 'Generated on',
    kinds: { project: 'Project', internship: 'Internship', supervision: 'Supervision', teaching: 'Teaching', other: 'Other' }
  }
};

const COLORS = { primary: '#0b4f6c', accent: '#01baef', text: '#222222', muted: '#666666' };

function localImage(p) {
  if (!p || !p.startsWith('/uploads/')) return null;
  const full = path.resolve('.' + p);
  return fs.existsSync(full) ? full : null;
}

const span = (a, b, t) => (a || b ? `${a || ''}${b !== undefined ? ' – ' + (b || t.present) : ''}` : '');

function pubLine(p) {
  const authors = (p.authors || []).map((a) => a.name).join(', ');
  return `${authors}. ${p.title}. ${p.venue ? p.venue + ', ' : ''}${p.year}.${p.doi ? ' doi:' + p.doi : ''}`;
}

/**
 * @param {object} profile  profil déjà filtré selon la visibilité
 * @param {Array} publications
 * @param {object} opts { lang: 'fr'|'en', template: 'classic'|'modern', teamName }
 */
export function buildCV(res, profile, publications, { lang = 'fr', template = 'classic', teamName } = {}) {
  const t = L[lang] || L.fr;
  const en = lang === 'en';
  const doc = new PDFDocument({ size: 'A4', margin: 50, info: { Title: `CV ${profile.fullName}` } });
  doc.pipe(res);

  const bio = (en && profile.bio_en) || profile.bio;
  const grade = (en && profile.grade_en) || profile.grade;
  const photo = localImage(profile.photo);

  // ---- En-tête ----
  if (template === 'modern') {
    doc.rect(0, 0, doc.page.width, 120).fill(COLORS.primary);
    if (photo) {
      try { doc.image(photo, 50, 20, { fit: [80, 80] }); } catch { /* image illisible */ }
    }
    const x = photo ? 150 : 50;
    doc.fillColor('#ffffff').fontSize(24).font('Helvetica-Bold').text(profile.fullName, x, 35);
    doc.fontSize(12).font('Helvetica').text([grade, teamName && `${t.team} ${teamName}`, 'LITAN – ESTIN'].filter(Boolean).join(' · '), x, 68);
    doc.y = 140;
  } else {
    if (photo) {
      try { doc.image(photo, doc.page.width - 130, 45, { fit: [80, 80] }); } catch { /* ignore */ }
    }
    doc.fillColor(COLORS.primary).fontSize(22).font('Helvetica-Bold').text(profile.fullName, 50, 50);
    doc.fillColor(COLORS.muted).fontSize(11).font('Helvetica')
      .text([grade, teamName && `${t.team} ${teamName}`, 'Laboratoire LITAN – ESTIN'].filter(Boolean).join(' · '));
    doc.moveDown(0.5);
    doc.moveTo(50, doc.y).lineTo(doc.page.width - 50, doc.y).strokeColor(COLORS.accent).lineWidth(2).stroke();
    doc.y = Math.max(doc.y + 10, 135);
  }
  doc.x = 50;

  const section = (title) => {
    doc.moveDown(0.8);
    doc.fillColor(COLORS.primary).font('Helvetica-Bold').fontSize(13).text(title.toUpperCase(), 50);
    if (template === 'modern') {
      doc.rect(50, doc.y + 1, 40, 2).fill(COLORS.accent);
      doc.moveDown(0.4);
    } else {
      doc.moveTo(50, doc.y + 1).lineTo(doc.page.width - 50, doc.y + 1).strokeColor('#dddddd').lineWidth(0.5).stroke();
      doc.moveDown(0.3);
    }
    doc.fillColor(COLORS.text).font('Helvetica').fontSize(10.5);
  };

  const contact = [profile.email, profile.phone, profile.office].filter(Boolean);
  if (contact.length) {
    section(t.contact);
    doc.text(contact.join('   ·   '));
  }
  if (bio) {
    section(t.bio);
    doc.text(bio, { align: 'justify' });
  }
  if (profile.researchAreas?.length) {
    section(t.areas);
    doc.text(profile.researchAreas.join(' · '));
  }
  const timeline = (items) =>
    items.forEach((e) => {
      doc.font('Helvetica-Bold').text(e.title, { continued: !!e.institution });
      if (e.institution) doc.font('Helvetica').text(` — ${e.institution}`);
      const s = span(e.startYear, e.endYear, t);
      if (s) doc.fillColor(COLORS.muted).fontSize(9.5).text(s).fillColor(COLORS.text).fontSize(10.5);
      if (e.description) doc.font('Helvetica').text(e.description);
      doc.moveDown(0.3);
    });
  if (profile.experience?.length) { section(t.experience); timeline(profile.experience); }
  if (profile.education?.length) { section(t.education); timeline(profile.education); }

  if (profile.works?.length) {
    section(t.works);
    profile.works.forEach((w) => {
      doc.font('Helvetica-Bold').text(`${t.kinds[w.kind] || ''} : `, { continued: true })
        .font('Helvetica').text(`${w.title} (${w.status === 'done' ? t.done : t.ongoing}${w.startYear ? ', ' + span(w.startYear, w.status === 'done' ? w.endYear : undefined, t) : ''})`);
      if (w.description) doc.fillColor(COLORS.muted).text(w.description).fillColor(COLORS.text);
      doc.moveDown(0.2);
    });
  }

  if (publications?.length) {
    section(`${t.publications} (${publications.length})`);
    publications.forEach((p, i) => {
      doc.text(`[${i + 1}] ${pubLine(p)}`, { align: 'left' });
      doc.moveDown(0.25);
    });
  }

  const links = Object.entries(profile.links || {}).filter(([, v]) => v);
  if (links.length) {
    section(t.links);
    links.forEach(([k, v]) => doc.text(`${k.toUpperCase()} : ${v}`));
  }

  doc.moveDown(1.5);
  doc.fillColor(COLORS.muted).fontSize(8)
    .text(`${t.generated} ${new Date().toLocaleDateString(en ? 'en-GB' : 'fr-FR')} — litan.estin.dz`, { align: 'center' });
  doc.end();
}

/** Rapport d'activité annuel (bonus du cahier des charges). */
export function buildAnnualReport(res, { year, settings, stats, teams, publications, events, projects, newMembers }) {
  const doc = new PDFDocument({ size: 'A4', margin: 50, info: { Title: `Rapport d'activité ${year}` } });
  doc.pipe(res);

  doc.rect(0, 0, doc.page.width, 160).fill(COLORS.primary);
  doc.fillColor('#fff').fontSize(30).font('Helvetica-Bold').text(settings?.acronym || 'LITAN', 50, 50);
  doc.fontSize(14).font('Helvetica').text(settings?.labName || '', 50, 90, { width: doc.page.width - 100 });
  doc.fontSize(18).text(`Rapport d'activité ${year}`, 50, 125);
  doc.y = 190;
  doc.x = 50;

  const h = (title) => {
    doc.moveDown(1);
    doc.fillColor(COLORS.primary).font('Helvetica-Bold').fontSize(15).text(title, 50);
    doc.rect(50, doc.y + 2, 50, 2).fill(COLORS.accent);
    doc.moveDown(0.6).fillColor(COLORS.text).font('Helvetica').fontSize(10.5);
  };

  h('1. Chiffres clés');
  [
    ['Membres actifs', stats.members],
    ['Membres permanents', stats.permanents],
    ['Membres associés', stats.associates],
    ['Équipes', stats.teams],
    [`Publications ${year}`, publications.length],
    [`Événements ${year}`, events.length],
    ['Projets en cours', stats.projectsOngoing],
    [`Nouveaux membres ${year}`, newMembers.length]
  ].forEach(([k, v]) => doc.text(`• ${k} : `, { continued: true }).font('Helvetica-Bold').text(String(v)).font('Helvetica'));

  h('2. Équipes');
  teams.forEach((tm) => {
    const n = publications.filter((p) => (p.teams || []).some((x) => x.toString() === tm._id.toString())).length;
    doc.font('Helvetica-Bold').text(tm.name, { continued: true }).font('Helvetica').text(` — ${tm.memberCount} membres, ${n} publication(s) en ${year}`);
    if (tm.axes?.length) doc.fillColor(COLORS.muted).text(`Axes : ${tm.axes.join(', ')}`).fillColor(COLORS.text);
    doc.moveDown(0.3);
  });

  h(`3. Publications ${year}`);
  if (!publications.length) doc.text('Aucune publication enregistrée.');
  publications.forEach((p, i) => { doc.text(`[${i + 1}] ${pubLine(p)}`); doc.moveDown(0.2); });

  h('4. Événements');
  if (!events.length) doc.text('Aucun événement enregistré.');
  events.forEach((e) => doc.text(`• ${new Date(e.start).toLocaleDateString('fr-FR')} — ${e.title}${e.location ? ' (' + e.location + ')' : ''}`));

  h('5. Projets de recherche');
  if (!projects.length) doc.text('Aucun projet enregistré.');
  projects.forEach((p) => doc.text(`• ${p.title}${p.acronym ? ' [' + p.acronym + ']' : ''} — ${p.status === 'ongoing' ? 'en cours' : p.status === 'done' ? 'terminé' : 'prévu'}`));

  h('6. Nouveaux membres');
  if (!newMembers.length) doc.text('Aucun nouveau membre.');
  newMembers.forEach((m) => doc.text(`• ${m.firstName} ${m.lastName} (${m.category})`));

  doc.moveDown(2).fillColor(COLORS.muted).fontSize(8)
    .text(`Rapport généré automatiquement le ${new Date().toLocaleDateString('fr-FR')}`, { align: 'center' });
  doc.end();
}
