import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, qs } from '../../api';
import { useLang } from '../../context/LangContext';
import { useFetch, Loader, ErrorBox, PageHeader, Empty, Avatar } from '../../components/ui';
import { useTeamsOptions } from '../../components/Form';

const daysLeft = (d) => Math.ceil((new Date(d) - new Date()) / 86400000);

export function OffersList() {
  const { t, tr, fmtDate } = useLang();
  const teams = useTeamsOptions();
  const [f, setF] = useState({ type: '', team: '' });
  const { data, loading, error } = useFetch(`/offers${qs(f)}`);
  return (
    <>
      <PageHeader title={t('offers.title')} />
      <div className="container section">
        <div className="filters">
          <div className="tabs">
            {['', 'internship', 'pfe', 'thesis', 'postdoc'].map((k) => (
              <button key={k} className={f.type === k ? 'active' : ''} onClick={() => setF({ ...f, type: k })}>{k ? t(`offers.types.${k}`) : t('common.all')}</button>
            ))}
          </div>
          <select value={f.team} onChange={(e) => setF({ ...f, team: e.target.value })}>
            <option value="">{t('common.team')} : {t('common.allF')}</option>
            {teams.map((tm) => <option key={tm._id} value={tm._id}>{tm.acronym || tm.name}</option>)}
          </select>
        </div>
        <ErrorBox error={error} />
        {loading ? <Loader /> : !data.length ? <Empty>{t('offers.empty')}</Empty> : (
          <div className="offer-list">
            {data.map((o) => (
              <Link key={o._id} to={`/offres/${o._id}`} className="offer-item">
                <span className={`tag tag-offer-${o.type}`}>{t(`offers.types.${o.type}`)}</span>
                <h3>{tr(o, 'title')}</h3>
                <p className="muted">
                  {o.team?.name} · {t('offers.supervisor')} : {o.supervisor?.firstName} {o.supervisor?.lastName}
                  {o.duration && ` · ${o.duration}`}
                </p>
                <p className={`deadline ${daysLeft(o.deadline) <= 7 ? 'soon' : ''}`}>⏳ {t('offers.deadline')} : {fmtDate(o.deadline)}</p>
              </Link>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

function ApplyForm({ offer }) {
  const { t } = useLang();
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  const [file, setFile] = useState(null);
  const [done, setDone] = useState(false);
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => fd.append(k, v));
    if (file) fd.append('cv', file);
    try {
      await api.post(`/offers/${offer._id}/apply`, fd);
      setDone(true);
    } catch (e2) {
      setErr(e2);
    } finally {
      setBusy(false);
    }
  };
  if (done) return <div className="alert alert-success">{t('offers.applied')}</div>;
  return (
    <form onSubmit={submit} className="form-grid">
      <label className="field"><span className="field-label">{t('common.name')} *</span><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
      <label className="field"><span className="field-label">{t('common.email')} *</span><input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
      <label className="field field-full"><span className="field-label">{t('common.message')}</span><textarea rows={4} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} /></label>
      <label className="field field-full"><span className="field-label">{t('offers.cvPdf')}</span><input type="file" accept="application/pdf" onChange={(e) => setFile(e.target.files[0])} /></label>
      <ErrorBox error={err} />
      <div className="form-actions field-full"><button className="btn" disabled={busy}>{t('common.send')}</button></div>
    </form>
  );
}

export function OfferDetail() {
  const { id } = useParams();
  const { t, tr, fmtDate } = useLang();
  const { data: o, loading, error } = useFetch(`/offers/${id}`);
  if (loading) return <Loader />;
  if (error) return <div className="container section"><ErrorBox error={error} /><Link to="/offres">← {t('nav.offers')}</Link></div>;
  const subject = encodeURIComponent(`[LITAN] ${t(`offers.types.${o.type}`)} : ${o.title}`);
  const open = o.status === 'approved' && daysLeft(o.deadline) >= 0;

  return (
    <div className="container section two-cols wide-left">
      <div>
        <Link to="/offres">← {t('nav.offers')}</Link>
        <p className="mt"><span className={`tag tag-offer-${o.type}`}>{t(`offers.types.${o.type}`)}</span> {o.status !== 'approved' && <span className="tag tag-warn">{t(`offers.status.${o.status}`)}</span>}</p>
        <h1>{tr(o, 'title')}</h1>
        <div className="prose">{(tr(o, 'description') || '').split('\n').filter(Boolean).map((p, i) => <p key={i}>{p}</p>)}</div>
        {o.requirements && (<><h2>{t('offers.requirements')}</h2><p>{o.requirements}</p></>)}
        {open && o.allowApplications && (<><h2>{t('offers.applyTitle')}</h2><ApplyForm offer={o} /></>)}
      </div>
      <aside className="info-box">
        <p><strong>{t('offers.supervisor')}</strong></p>
        <Link to={`/membres/${o.supervisor?._id}`} className="person-inline"><Avatar user={o.supervisor} size={40} /> {o.supervisor?.firstName} {o.supervisor?.lastName}</Link>
        {o.coSupervisors?.length > 0 && <p className="muted">+ {o.coSupervisors.join(', ')}</p>}
        <p><strong>{t('common.team')}</strong><br /><Link to={`/equipes/${o.team?.slug}`}>{o.team?.name}</Link></p>
        {o.duration && <p><strong>{t('offers.duration')}</strong><br />{o.duration}</p>}
        <p><strong>{t('offers.deadline')}</strong><br />{fmtDate(o.deadline)}</p>
        {o.contactEmail && <a className="btn btn-block" href={`mailto:${o.contactEmail}?subject=${subject}`}>✉️ {t('offers.contactSupervisor')}</a>}
      </aside>
    </div>
  );
}
