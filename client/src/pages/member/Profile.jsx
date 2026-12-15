import { useEffect, useState } from 'react';
import { api, apiUrl } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { useLang } from '../../context/LangContext';
import { useFetch, Loader, ErrorBox, Avatar, VisibilitySelect } from '../../components/ui';

const LINKS = ['orcid', 'scholar', 'researchgate', 'dblp', 'linkedin', 'website'];

/** Libellé + sélecteur de visibilité à côté. */
function VisRow({ label, vis, onVis, children, full }) {
  return (
    <div className={`field ${full ? 'field-full' : ''}`}>
      <div className="field-label vis-row">
        <span>{label}</span>
        {vis !== undefined && <VisibilitySelect value={vis} onChange={onVis} />}
      </div>
      {children}
    </div>
  );
}

function TimelineEditor({ items = [], onChange, t }) {
  const set = (i, k, v) => onChange(items.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  return (
    <div className="repeat-list">
      {items.map((e, i) => (
        <div className="repeat-item" key={e._id || i}>
          <input placeholder={t('space.itemTitle')} value={e.title || ''} onChange={(ev) => set(i, 'title', ev.target.value)} />
          <input placeholder={t('space.institution')} value={e.institution || ''} onChange={(ev) => set(i, 'institution', ev.target.value)} />
          <input type="number" placeholder={t('space.start')} value={e.startYear || ''} onChange={(ev) => set(i, 'startYear', ev.target.value)} />
          <input type="number" placeholder={t('space.end')} value={e.endYear || ''} onChange={(ev) => set(i, 'endYear', ev.target.value)} />
          <button type="button" className="btn-icon" onClick={() => onChange(items.filter((_, j) => j !== i))}>✕</button>
        </div>
      ))}
      <button type="button" className="btn btn-small btn-ghost" onClick={() => onChange([...items, { title: '' }])}>+ {t('space.addEntry')}</button>
    </div>
  );
}

function WorksEditor({ items = [], onChange, t }) {
  const set = (i, k, v) => onChange(items.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  return (
    <div className="repeat-list">
      {items.map((w, i) => (
        <div className="repeat-item work-item" key={w._id || i}>
          <select value={w.kind} onChange={(e) => set(i, 'kind', e.target.value)}>
            {Object.keys(t('members.kinds')).map((k) => <option key={k} value={k}>{t(`members.kinds.${k}`)}</option>)}
          </select>
          <input className="grow" placeholder={t('space.itemTitle')} value={w.title || ''} onChange={(e) => set(i, 'title', e.target.value)} required />
          <select value={w.status} onChange={(e) => set(i, 'status', e.target.value)}>
            <option value="ongoing">{t('members.ongoing')}</option>
            <option value="done">{t('members.done')}</option>
          </select>
          <input type="number" placeholder={t('space.start')} value={w.startYear || ''} onChange={(e) => set(i, 'startYear', e.target.value)} />
          <input type="number" placeholder={t('space.end')} value={w.endYear || ''} onChange={(e) => set(i, 'endYear', e.target.value)} />
          <VisibilitySelect value={w.visibility} onChange={(v) => set(i, 'visibility', v)} />
          <button type="button" className="btn-icon" onClick={() => onChange(items.filter((_, j) => j !== i))}>✕</button>
          <textarea className="full" rows={2} placeholder={t('space.description')} value={w.description || ''} onChange={(e) => set(i, 'description', e.target.value)} />
        </div>
      ))}
      <button type="button" className="btn btn-small btn-ghost" onClick={() => onChange([...items, { kind: 'project', status: 'ongoing', visibility: 'public', title: '' }])}>+ {t('space.addWork')}</button>
    </div>
  );
}

export default function Profile() {
  const { t, lang } = useLang();
  const { refresh } = useAuth();
  const { data, loading, error } = useFetch('/users/me/profile');
  const [p, setP] = useState(null);
  const [msg, setMsg] = useState(null);
  const [err, setErr] = useState(null);

  useEffect(() => {
    if (data) setP({ ...data, researchAreas: (data.researchAreas || []).join(', '), links: data.links || {}, visibility: data.visibility || {} });
  }, [data]);

  if (loading || !p) return <><ErrorBox error={error} /><Loader /></>;

  const set = (k) => (e) => setP({ ...p, [k]: e.target ? e.target.value : e });
  const setVis = (k) => (v) => setP({ ...p, visibility: { ...p.visibility, [k]: v } });

  const save = async (e) => {
    e.preventDefault();
    setErr(null);
    try {
      const body = { ...p, researchAreas: p.researchAreas.split(',').map((s) => s.trim()).filter(Boolean) };
      delete body.team;
      await api.put('/users/me/profile', body);
      setMsg(t('common.saved'));
      refresh();
      setTimeout(() => setMsg(null), 2500);
    } catch (e2) {
      setErr(e2);
    }
  };

  const onPhoto = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('photo', file);
    try {
      const { photo } = await api.post('/users/me/photo', fd);
      setP({ ...p, photo });
      refresh();
    } catch (e2) {
      setErr(e2);
    }
  };

  return (
    <form onSubmit={save}>
      <div className="dash-head">
        <h1>{t('space.profile')}</h1>
        <div className="row-inline">
          <a className="btn btn-ghost btn-small" href={apiUrl(`/users/${p._id}/cv?template=classic&lang=${lang}`)} target="_blank" rel="noreferrer">CV ({t('members.cvClassic')})</a>
          <a className="btn btn-ghost btn-small" href={apiUrl(`/users/${p._id}/cv?template=modern&lang=${lang}`)} target="_blank" rel="noreferrer">CV ({t('members.cvModern')})</a>
          <button className="btn">{t('common.save')}</button>
        </div>
      </div>
      {msg && <div className="alert alert-success">{msg}</div>}
      <ErrorBox error={err} />
      <p className="alert">{t('space.visibilityHelp')}</p>

      <fieldset className="panel">
        <legend>{t('space.identity')}</legend>
        <div className="form-grid">
          <VisRow label={t('space.photo')} vis={p.visibility.photo} onVis={setVis('photo')}>
            <div className="row-inline"><Avatar user={p} size={72} /><input type="file" accept="image/*" onChange={onPhoto} /></div>
          </VisRow>
          <VisRow label={t('space.wholeProfile')} vis={p.visibility.profile} onVis={setVis('profile')}>
            <small className="muted">{p.email} · {p.team?.name || t('common.noTeam')}</small>
          </VisRow>
          <label className="field"><span className="field-label">Prénom</span><input value={p.firstName} onChange={set('firstName')} required /></label>
          <label className="field"><span className="field-label">Nom</span><input value={p.lastName} onChange={set('lastName')} required /></label>
          <label className="field"><span className="field-label">{t('space.grade')} (FR)</span><input value={p.grade || ''} onChange={set('grade')} /></label>
          <label className="field"><span className="field-label">{t('space.grade')} (EN)</span><input value={p.grade_en || ''} onChange={set('grade_en')} /></label>
          <VisRow label={t('common.email')} vis={p.visibility.email} onVis={setVis('email')}><input value={p.email} disabled /></VisRow>
          <VisRow label={t('space.phone')} vis={p.visibility.phone} onVis={setVis('phone')}><input value={p.phone || ''} onChange={set('phone')} /></VisRow>
          <VisRow label={t('space.office')} vis={p.visibility.office} onVis={setVis('office')}><input value={p.office || ''} onChange={set('office')} /></VisRow>
          <VisRow label={`${t('members.areas')} (${t('space.areasHelp')})`} vis={p.visibility.researchAreas} onVis={setVis('researchAreas')}>
            <input value={p.researchAreas} onChange={set('researchAreas')} />
          </VisRow>
          <VisRow label={t('space.bio')} vis={p.visibility.bio} onVis={setVis('bio')} full><textarea rows={4} value={p.bio || ''} onChange={set('bio')} /></VisRow>
          <label className="field field-full"><span className="field-label">{t('space.bioEn')}</span><textarea rows={3} value={p.bio_en || ''} onChange={set('bio_en')} /></label>
        </div>
      </fieldset>

      <fieldset className="panel">
        <legend className="vis-row">{t('members.links')} <VisibilitySelect value={p.visibility.links} onChange={setVis('links')} /></legend>
        <div className="form-grid">
          {LINKS.map((k) => (
            <label key={k} className="field"><span className="field-label">{k.toUpperCase()}</span>
              <input value={p.links[k] || ''} placeholder={k === 'orcid' ? '0000-0000-0000-0000' : 'https://'} onChange={(e) => setP({ ...p, links: { ...p.links, [k]: e.target.value } })} />
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="panel">
        <legend>{t('members.works')}</legend>
        <WorksEditor items={p.works} onChange={(v) => setP({ ...p, works: v })} t={t} />
      </fieldset>

      {['experience', 'education'].map((k) => (
        <fieldset className="panel" key={k}>
          <legend className="vis-row">{t(`members.${k}`)} <VisibilitySelect value={p.visibility[k]} onChange={setVis(k)} /></legend>
          <TimelineEditor items={p[k]} onChange={(v) => setP({ ...p, [k]: v })} t={t} />
        </fieldset>
      ))}

      <div className="form-actions"><button className="btn">{t('common.save')}</button></div>
    </form>
  );
}

export function Password() {
  const { t } = useLang();
  const [f, setF] = useState({ currentPassword: '', newPassword: '' });
  const [msg, setMsg] = useState(null);
  const [err, setErr] = useState(null);
  const submit = async (e) => {
    e.preventDefault();
    setErr(null);
    try {
      await api.post('/auth/change-password', f);
      setMsg(t('common.saved'));
      setF({ currentPassword: '', newPassword: '' });
    } catch (e2) {
      setErr(e2);
    }
  };
  return (
    <form onSubmit={submit} className="form-stack narrow-form">
      <h1>{t('space.password')}</h1>
      <p className="muted">Pour les comptes associés (connexion par e-mail). Les comptes Google @estin.dz n’en ont pas besoin.</p>
      {msg && <div className="alert alert-success">{msg}</div>}
      <ErrorBox error={err} />
      <label className="field"><span className="field-label">Mot de passe actuel</span><input type="password" value={f.currentPassword} onChange={(e) => setF({ ...f, currentPassword: e.target.value })} /></label>
      <label className="field"><span className="field-label">Nouveau mot de passe</span><input type="password" minLength={10} required value={f.newPassword} onChange={(e) => setF({ ...f, newPassword: e.target.value })} /></label>
      <button className="btn">{t('common.save')}</button>
    </form>
  );
}
