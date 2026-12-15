import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { useLang } from '../../context/LangContext';
import { useFetch, Loader, ErrorBox, Avatar } from '../../components/ui';
import { Field } from '../../components/Form';
import CrudManager from '../../components/CrudManager';
import { contentConfigs } from '../../components/contentConfigs';

/** Le responsable met à jour la page de son équipe (résumé, axes, image, membres). */
export function TeamManage() {
  const { id } = useParams();
  const { t } = useLang();
  const { isStaff } = useAuth();
  const { data, loading, error, reload } = useFetch(`/teams/${id}`);
  const all = useFetch('/users');
  const [f, setF] = useState(null);
  const [msg, setMsg] = useState(null);
  const [err, setErr] = useState(null);
  const [toAdd, setToAdd] = useState('');

  useEffect(() => {
    if (data) setF({ summary: data.summary || '', summary_en: data.summary_en || '', axes: data.axes || [], axes_en: data.axes_en || [], image: data.image || '', name_en: data.name_en || '' });
  }, [data]);

  if (loading || !f) return <><ErrorBox error={error} /><Loader /></>;

  const save = async (e) => {
    e.preventDefault();
    setErr(null);
    try {
      const clean = (a) => (a || []).map((s) => s.trim()).filter(Boolean);
      await api.put(`/teams/${data._id}`, { ...f, axes: clean(f.axes), axes_en: clean(f.axes_en) });
      setMsg(t('common.saved'));
      setTimeout(() => setMsg(null), 2500);
    } catch (e2) {
      setErr(e2);
    }
  };
  const members = async (body) => {
    await api.put(`/teams/${data._id}/members`, body).catch((e) => alert(e.message));
    setToAdd('');
    reload();
  };
  const candidates = (all.data || []).filter((u) => !data.members.some((m) => m._id === u._id));

  return (
    <>
      <div className="dash-head">
        <h1>{data.name}</h1>
        <Link className="btn btn-ghost btn-small" to={`/equipes/${data.slug}`}>{t('space.teamPage')} ↗</Link>
      </div>
      {!isStaff && <p className="muted">Le nom de l’équipe, sa création et sa fusion relèvent de l’administrateur du site.</p>}
      {msg && <div className="alert alert-success">{msg}</div>}
      <ErrorBox error={err} />
      <form onSubmit={save} className="panel form-grid">
        <Field field={{ name: 'name_en', label: 'Nom (EN)', full: true }} value={f.name_en} onChange={(v) => setF({ ...f, name_en: v })} />
        <Field field={{ name: 'summary', label: 'Résumé des travaux (FR)', type: 'textarea', rows: 6 }} value={f.summary} onChange={(v) => setF({ ...f, summary: v })} />
        <Field field={{ name: 'summary_en', label: 'Summary (EN)', type: 'textarea', rows: 6 }} value={f.summary_en} onChange={(v) => setF({ ...f, summary_en: v })} />
        <Field field={{ name: 'axes', label: `${t('teams.axes')} (FR)`, type: 'tags' }} value={f.axes} onChange={(v) => setF({ ...f, axes: v })} />
        <Field field={{ name: 'axes_en', label: `${t('teams.axes')} (EN)`, type: 'tags' }} value={f.axes_en} onChange={(v) => setF({ ...f, axes_en: v })} />
        <Field field={{ name: 'image', label: 'Image', type: 'image' }} value={f.image} onChange={(v) => setF({ ...f, image: v })} />
        <div className="form-actions field-full"><button className="btn">{t('common.save')}</button></div>
      </form>

      <section className="panel">
        <h2>{t('space.manageMembers')} ({data.members.length})</h2>
        <ul className="simple-list">
          {data.members.map((m) => (
            <li key={m._id} className="row-between">
              <span className="person-inline"><Avatar user={m} size={32} /> {m.firstName} {m.lastName} <small className="muted">{t(`members.categories.${m.category}`)}</small></span>
              {m._id !== data.leader?._id && <button className="btn btn-small btn-ghost" onClick={() => members({ remove: [m._id] })}>Retirer</button>}
            </li>
          ))}
        </ul>
        <div className="row-inline">
          <select value={toAdd} onChange={(e) => setToAdd(e.target.value)}>
            <option value="">{t('space.addMember')}…</option>
            {candidates.map((u) => <option key={u._id} value={u._id}>{u.lastName} {u.firstName}{u.team ? ` (${u.team.acronym || u.team.name})` : ''}</option>)}
          </select>
          <button className="btn btn-small" disabled={!toAdd} onClick={() => members({ add: [toAdd] })}>{t('common.add')}</button>
        </div>
      </section>
    </>
  );
}

/** Actualités, événements, projets et équipements gérés par le responsable (ou la direction). */
export function TeamContent({ staffLinks }) {
  const { t, fmtDate } = useLang();
  const cfg = contentConfigs(t, fmtDate);
  const keys = ['news', 'events', 'projects', 'equipment', ...(staffLinks ? ['links'] : [])];
  const [tab, setTab] = useState('news');
  const c = cfg[tab];
  return (
    <>
      <div className="dash-head">
        <h1>{t('space.content')}</h1>
        <div className="tabs">{keys.map((k) => <button key={k} className={tab === k ? 'active' : ''} onClick={() => setTab(k)}>{cfg[k].title}</button>)}</div>
      </div>
      <CrudManager key={tab} {...c} />
    </>
  );
}
