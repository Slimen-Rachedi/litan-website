import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api';
import { useLang } from '../../context/LangContext';
import { useFetch, Loader, PageHeader, ErrorBox } from '../../components/ui';

export function About() {
  const { t, tr } = useLang();
  const { data: s, loading } = useFetch('/settings');
  const teams = useFetch('/teams');
  if (loading) return <Loader />;
  return (
    <>
      <PageHeader title={t('about.title')} subtitle={tr(s, 'labName')} />
      <div className="container section prose">
        <p className="lead-text">{tr(s, 'about')}</p>
        {tr(s, 'mission') && (
          <>
            <h2>{t('about.mission')}</h2>
            <p>{tr(s, 'mission')}</p>
          </>
        )}
        {s.directorName && (
          <>
            <h2>{t('about.director')}</h2>
            <p>{s.directorName}</p>
          </>
        )}
        <h2>{t('about.organisation')}</h2>
        <div className="grid grid-3">
          {(teams.data || []).map((tm) => (
            <Link key={tm._id} to={`/equipes/${tm.slug}`} className="card card-link">
              <div className="card-body">
                <div className="card-meta">{tm.acronym}</div>
                <h3 className="card-title">{tr(tm, 'name')}</h3>
                {tm.leader && <small className="muted">{t('teams.leader')} : {tm.leader.firstName} {tm.leader.lastName}</small>}
              </div>
            </Link>
          ))}
        </div>
      </div>
    </>
  );
}

export function Contact() {
  const { t } = useLang();
  const { data: s } = useFetch('/settings');
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState(null);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setErr(null);
    try {
      await api.post('/contact', form);
      setSent(true);
    } catch (e2) {
      setErr(e2);
    }
  };

  return (
    <>
      <PageHeader title={t('contact.title')} subtitle={t('contact.subtitle')} />
      <div className="container section two-cols">
        <div>
          {sent ? (
            <div className="alert alert-success">{t('contact.sent')}</div>
          ) : (
            <form className="form-grid" onSubmit={submit}>
              <label className="field"><span className="field-label">{t('common.name')} *</span><input required value={form.name} onChange={set('name')} /></label>
              <label className="field"><span className="field-label">{t('common.email')} *</span><input type="email" required value={form.email} onChange={set('email')} /></label>
              <label className="field field-full"><span className="field-label">{t('contact.subject')}</span><input value={form.subject} onChange={set('subject')} /></label>
              <label className="field field-full"><span className="field-label">{t('common.message')} *</span><textarea rows={6} required value={form.message} onChange={set('message')} /></label>
              <ErrorBox error={err} />
              <div className="form-actions field-full"><button className="btn">{t('common.send')}</button></div>
            </form>
          )}
        </div>
        {s && (
          <aside className="info-box">
            <h3>{s.acronym}</h3>
            {s.address && <p><strong>{t('contact.address')}</strong><br />{s.address}</p>}
            {s.email && <p><strong>{t('common.email')}</strong><br /><a href={`mailto:${s.email}`}>{s.email}</a></p>}
            {s.phone && <p><strong>{t('contact.phone')}</strong><br />{s.phone}</p>}
            {s.mapEmbedUrl && <iframe title="map" src={s.mapEmbedUrl} className="map" loading="lazy" />}
          </aside>
        )}
      </div>
    </>
  );
}
