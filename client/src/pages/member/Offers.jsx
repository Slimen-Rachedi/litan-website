import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, apiUrl } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { useLang } from '../../context/LangContext';
import { useFetch, Loader, ErrorBox, Empty, Modal } from '../../components/ui';
import { Field, cleanPayload } from '../../components/Form';

function offerFields(t) {
  return [
    { name: 'type', label: t('common.type'), type: 'select', required: true, options: Object.keys(t('offers.types')).map((k) => ({ value: k, label: t(`offers.types.${k}`) })) },
    { name: 'team', label: t('common.team'), type: 'team', required: true, allowEmpty: true },
    { name: 'title', label: `${t('space.itemTitle')} (FR)`, required: true, full: true },
    { name: 'title_en', label: `${t('space.itemTitle')} (EN)`, full: true },
    { name: 'description', label: 'Description (FR)', type: 'textarea', required: true, full: true, rows: 7 },
    { name: 'description_en', label: 'Description (EN)', type: 'textarea', full: true },
    { name: 'requirements', label: t('offers.requirements'), type: 'textarea', rows: 3, full: true },
    { name: 'supervisor', label: t('offers.supervisor'), type: 'user', help: 'Vide = vous-même' },
    { name: 'coSupervisors', label: 'Co-encadrants', type: 'tags' },
    { name: 'contactEmail', label: 'E-mail de contact', type: 'email', help: 'Vide = e-mail de l’encadrant' },
    { name: 'duration', label: t('offers.duration') },
    { name: 'deadline', label: t('offers.deadline'), type: 'date', required: true },
    { name: 'allowApplications', label: t('offers.apply'), type: 'checkbox' }
  ];
}

export function OfferEditor({ initial, onClose, onSaved }) {
  const { t } = useLang();
  const fields = offerFields(t);
  const [o, setO] = useState(initial);
  const [err, setErr] = useState(null);
  const save = async (e) => {
    e.preventDefault();
    setErr(null);
    try {
      const body = cleanPayload(fields, o);
      if (!body.supervisor) delete body.supervisor;
      if (o._id) await api.put(`/offers/${o._id}`, body);
      else await api.post('/offers', body);
      onSaved();
    } catch (e2) {
      setErr(e2);
    }
  };
  return (
    <Modal title={o._id ? t('common.edit') : t('space.newOffer')} onClose={onClose} wide>
      <form className="form-grid" onSubmit={save}>
        {fields.map((f) => <Field key={f.name} field={f} value={o[f.name]} onChange={(v) => setO((s) => ({ ...s, [f.name]: v }))} />)}
        <p className="field-full muted">Une offre est publiée après validation par le responsable d’équipe ou le directeur, puis retirée automatiquement à la date limite.</p>
        <ErrorBox error={err} />
        <div className="form-actions field-full">
          <button type="button" className="btn btn-ghost" onClick={onClose}>{t('common.cancel')}</button>
          <button className="btn">{t('common.save')}</button>
        </div>
      </form>
    </Modal>
  );
}

function Applications({ offer, onClose }) {
  const { t, fmtDate } = useLang();
  const { data, loading, reload } = useFetch(`/offers/${offer._id}/applications`);
  const setStatus = async (a, status) => {
    await api.patch(`/offers/applications/${a._id}`, { status });
    reload();
  };
  return (
    <Modal title={`${t('space.applications')} — ${offer.title}`} onClose={onClose} wide>
      {loading ? <Loader /> : !data.length ? <Empty /> : (
        <ul className="app-list">
          {data.map((a) => (
            <li key={a._id} className={`app-item status-${a.status}`}>
              <div>
                <strong>{a.name}</strong> — <a href={`mailto:${a.email}`}>{a.email}</a> <small className="muted">{fmtDate(a.createdAt)}</small>
                {a.message && <p>{a.message}</p>}
              </div>
              <div className="actions">
                {a.cvFile && <a className="btn btn-small btn-ghost" href={apiUrl(`/offers/applications/${a._id}/cv`)} target="_blank" rel="noreferrer">CV</a>}
                <select value={a.status} onChange={(e) => setStatus(a, e.target.value)}>
                  <option value="new">Nouvelle</option><option value="seen">Vue</option><option value="shortlisted">Retenue</option><option value="rejected">Non retenue</option>
                </select>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}

export default function MyOffers() {
  const { t, fmtDate } = useLang();
  const { user } = useAuth();
  const { data, loading, error, reload } = useFetch('/offers/mine');
  const [edit, setEdit] = useState(null);
  const [apps, setApps] = useState(null);

  const remove = async (o) => {
    if (!confirm(t('common.confirmDelete'))) return;
    await api.del(`/offers/${o._id}`);
    reload();
  };

  return (
    <>
      <div className="dash-head">
        <h1>{t('space.myOffers')}</h1>
        <button className="btn" onClick={() => setEdit({ type: 'pfe', team: user.team || '', allowApplications: true })}>+ {t('space.newOffer')}</button>
      </div>
      <ErrorBox error={error} />
      {loading ? <Loader /> : !data.length ? <Empty /> : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>{t('space.itemTitle')}</th><th>{t('common.type')}</th><th>{t('offers.deadline')}</th><th>{t('common.status')}</th><th>{t('space.applications')}</th><th /></tr></thead>
            <tbody>
              {data.map((o) => (
                <tr key={o._id}>
                  <td data-label={t('space.itemTitle')}><Link to={`/offres/${o._id}`}>{o.title}</Link>{o.reviewNote && <small className="muted"><br />💬 {o.reviewNote}</small>}</td>
                  <td data-label={t('common.type')}>{t(`offers.types.${o.type}`)}</td>
                  <td data-label={t('offers.deadline')}>{fmtDate(o.deadline)}</td>
                  <td data-label={t('common.status')}><span className={`tag status-${o.status}`}>{t(`offers.status.${o.status}`)}</span></td>
                  <td data-label={t('space.applications')}><button className="btn btn-small btn-ghost" onClick={() => setApps(o)}>{o.applications}</button></td>
                  <td className="actions">
                    <button className="btn btn-small btn-ghost" onClick={() => setEdit(o)}>{t('common.edit')}</button>
                    <button className="btn btn-small btn-danger" onClick={() => remove(o)}>{t('common.delete')}</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {edit && <OfferEditor initial={edit} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); reload(); }} />}
      {apps && <Applications offer={apps} onClose={() => setApps(null)} />}
    </>
  );
}

/** Validation des offres par le responsable d'équipe / la direction. */
export function OfferReview() {
  const { t, fmtDate } = useLang();
  const [status, setStatus] = useState('pending');
  const { data, loading, error, reload } = useFetch(`/offers/review?status=${status}`);
  const review = async (o, s) => {
    const note = s === 'rejected' ? prompt('Motif (optionnel) :') || '' : '';
    await api.patch(`/offers/${o._id}/review`, { status: s, note }).catch((e) => alert(e.message));
    reload();
  };
  return (
    <>
      <div className="dash-head">
        <h1>{t('space.review')}</h1>
        <div className="tabs">
          {['pending', 'approved', 'rejected', 'expired'].map((s) => <button key={s} className={status === s ? 'active' : ''} onClick={() => setStatus(s)}>{t(`offers.status.${s}`)}</button>)}
        </div>
      </div>
      <ErrorBox error={error} />
      {loading ? <Loader /> : !data.length ? <Empty /> : (
        <div className="offer-list">
          {data.map((o) => (
            <div key={o._id} className="offer-item static">
              <span className="tag">{t(`offers.types.${o.type}`)}</span> <span className="tag tag-team">{o.team?.name}</span>
              <h3><Link to={`/offres/${o._id}`}>{o.title}</Link></h3>
              <p className="muted">{t('offers.supervisor')} : {o.supervisor?.firstName} {o.supervisor?.lastName} · {t('offers.deadline')} : {fmtDate(o.deadline)} · par {o.createdBy?.firstName} {o.createdBy?.lastName}</p>
              <p className="clamp-3">{o.description}</p>
              <div className="row-inline">
                {o.status !== 'approved' && <button className="btn btn-small" onClick={() => review(o, 'approved')}>✓ {t('space.approve')}</button>}
                {o.status !== 'rejected' && <button className="btn btn-small btn-danger" onClick={() => review(o, 'rejected')}>✕ {t('space.reject')}</button>}
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
