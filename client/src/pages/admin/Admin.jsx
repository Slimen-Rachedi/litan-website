import { useEffect, useState } from 'react';
import { NavLink, Outlet, Link } from 'react-router-dom';
import { api, apiUrl } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { useLang } from '../../context/LangContext';
import { useFetch, Loader, ErrorBox, Empty, BarChart, Modal, Avatar } from '../../components/ui';
import { Field, resetOptionCaches, useTeamsOptions } from '../../components/Form';

export function AdminLayout() {
  const { t } = useLang();
  return (
    <div className="container dashboard-layout">
      <aside className="side-nav">
        <h3>{t('admin.title')}</h3>
        <NavLink end to="/admin">{t('admin.dashboard')}</NavLink>
        <NavLink to="/admin/comptes">{t('admin.users')}</NavLink>
        <NavLink to="/admin/equipes">{t('admin.teams')}</NavLink>
        <NavLink to="/admin/contenus">{t('admin.content')}</NavLink>
        <NavLink to="/admin/offres">{t('space.review')}</NavLink>
        <NavLink to="/admin/messages">{t('admin.messages')}</NavLink>
        <NavLink to="/admin/journal">{t('admin.journal')}</NavLink>
        <NavLink to="/admin/reglages">{t('admin.settings')}</NavLink>
        <NavLink to="/espace">← {t('space.title')}</NavLink>
      </aside>
      <section className="dash-content"><Outlet /></section>
    </div>
  );
}

// ---------------- Tableau de bord ----------------
export function Dashboard() {
  const { t } = useLang();
  const { data: s, loading, error } = useFetch('/stats');
  const [year, setYear] = useState(new Date().getFullYear());
  if (loading) return <Loader />;
  if (error) return <ErrorBox error={error} />;
  const cat = s.membersByCategory.map((x) => ({ ...x, label: t(`members.categories.${x.label}`) }));
  return (
    <>
      <h1>{t('admin.dashboard')}</h1>
      <div className="kpis">
        {[['members', s.members], ['teams', s.teams], ['publications', s.publications], ['projects', s.projects]].map(([k, v]) => (
          <div key={k} className="kpi"><strong>{v}</strong><span>{t(`home.stats.${k}`)}</span></div>
        ))}
      </div>
      <div className="alerts-row">
        {s.pendingUsers > 0 && <Link className="alert alert-warn" to="/admin/comptes">⏳ {s.pendingUsers} {t('admin.pendingUsers')}</Link>}
        {s.pendingOffers > 0 && <Link className="alert alert-warn" to="/admin/offres">📝 {s.pendingOffers} {t('admin.pendingOffers')}</Link>}
        {s.unreadMessages > 0 && <Link className="alert" to="/admin/messages">✉️ {s.unreadMessages} messages {t('admin.unread')}</Link>}
      </div>
      <div className="grid grid-2">
        <div className="panel"><h3>{t('admin.pubsByYear')}</h3><BarChart data={s.publicationsByYear} /></div>
        <div className="panel"><h3>{t('admin.pubsByTeam')}</h3><BarChart data={s.publicationsByTeam} color="var(--accent-dark)" /></div>
        <div className="panel"><h3>{t('admin.membersByCategory')}</h3><BarChart data={cat} color="var(--success)" /></div>
        <div className="panel">
          <h3>{t('admin.report')}</h3>
          <p className="muted">Publications, événements, projets, nouveaux membres et chiffres clés de l’année, au format PDF.</p>
          <div className="row-inline">
            <input type="number" value={year} onChange={(e) => setYear(e.target.value)} style={{ width: 110 }} />
            <a className="btn" href={apiUrl(`/report/${year}`)} target="_blank" rel="noreferrer">{t('admin.generateReport')}</a>
          </div>
        </div>
      </div>
    </>
  );
}

// ---------------- Comptes ----------------
function InviteModal({ onClose, onDone }) {
  const { t } = useLang();
  const [f, setF] = useState({ email: '', firstName: '', lastName: '', memberType: 'permanent', category: 'enseignant-chercheur', team: '', role: 'member', withPassword: true });
  const isSchool = /@estin\.dz$/i.test(f.email.trim());
  const [link, setLink] = useState(null);
  const [err, setErr] = useState(null);
  const submit = async (e) => {
    e.preventDefault();
    setErr(null);
    try {
      const r = await api.post('/admin/users', f);
      onDone();
      if (r.inviteLink) setLink(r.inviteLink);
      else onClose();
    } catch (e2) {
      setErr(e2);
    }
  };
  const cats = Object.keys(t('members.categories')).map((c) => ({ value: c, label: t(`members.categories.${c}`) }));
  return (
    <Modal title={t('admin.invite')} onClose={onClose} wide>
      {link ? (
        <div className="form-stack">
          <div className="alert alert-success">{t('admin.inviteLink')} (valable 14 jours) :</div>
          <input readOnly value={link} onFocus={(e) => e.target.select()} />
          <button className="btn" onClick={() => navigator.clipboard?.writeText(link)}>Copier</button>
        </div>
      ) : (
        <form onSubmit={submit} className="form-grid">
          <p className="field-full muted">{t('admin.inviteHelp')}</p>
          <Field field={{ name: 'email', label: t('common.email'), type: 'email', required: true, full: true }} value={f.email} onChange={(v) => setF({ ...f, email: v })} />
          <Field field={{ name: 'firstName', label: 'Prénom', required: true }} value={f.firstName} onChange={(v) => setF({ ...f, firstName: v })} />
          <Field field={{ name: 'lastName', label: 'Nom', required: true }} value={f.lastName} onChange={(v) => setF({ ...f, lastName: v })} />
          <Field field={{ name: 'memberType', label: t('admin.memberType'), type: 'select', required: true, options: [{ value: 'permanent', label: t('members.permanent') }, { value: 'associate', label: t('members.associate') }] }} value={f.memberType} onChange={(v) => setF({ ...f, memberType: v })} />
          <Field field={{ name: 'category', label: 'Catégorie', type: 'select', required: true, options: cats }} value={f.category} onChange={(v) => setF({ ...f, category: v })} />
          <Field field={{ name: 'team', label: t('common.team'), type: 'team' }} value={f.team} onChange={(v) => setF({ ...f, team: v })} />
          <Field field={{ name: 'role', label: t('admin.role'), type: 'select', required: true, options: [{ value: 'member', label: t('admin.roles.member') }, { value: 'director', label: t('admin.roles.director') }] }} value={f.role} onChange={(v) => setF({ ...f, role: v })} />
          {isSchool && (
            <Field field={{ name: 'withPassword', label: 'Connexion par mot de passe (lien d’activation)', type: 'checkbox', full: true, help: 'À cocher tant que la connexion Google n’est pas configurée : la personne choisit son mot de passe via le lien. Elle pourra aussi utiliser Google plus tard.' }} value={f.withPassword} onChange={(v) => setF({ ...f, withPassword: v })} />
          )}
          <ErrorBox error={err} />
          <div className="form-actions field-full"><button className="btn">{t('common.create')}</button></div>
        </form>
      )}
    </Modal>
  );
}

export function Users() {
  const { t, fmtDate } = useLang();
  const { user: me } = useAuth();
  const teams = useTeamsOptions();
  const [status, setStatus] = useState('pending');
  const { data, loading, error, reload } = useFetch(`/admin/users${status ? `?status=${status}` : ''}`);
  const [invite, setInvite] = useState(false);

  const patch = async (u, body) => {
    try {
      await api.patch(`/admin/users/${u._id}`, body);
      resetOptionCaches();
      reload();
    } catch (e) {
      alert(e.message);
    }
  };
  const del = async (u) => {
    if (!confirm(`${t('common.confirmDelete')} ${u.email}`)) return;
    await api.del(`/admin/users/${u._id}`).catch((e) => alert(e.message));
    reload();
  };
  const reinvite = async (u) => {
    const { inviteLink } = await api.post(`/admin/users/${u._id}/invite`);
    prompt('Lien d’activation (14 jours) :', inviteLink);
  };

  return (
    <>
      <div className="dash-head">
        <h1>{t('admin.users')}</h1>
        <button className="btn" onClick={() => setInvite(true)}>+ {t('admin.invite')}</button>
      </div>
      <div className="tabs">
        {['pending', 'active', 'disabled', 'rejected', ''].map((s) => (
          <button key={s} className={status === s ? 'active' : ''} onClick={() => setStatus(s)}>{s ? t(`admin.statuses.${s}`) : t('common.all')}</button>
        ))}
      </div>
      <ErrorBox error={error} />
      {loading ? <Loader /> : !data.length ? <Empty /> : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>{t('common.name')}</th><th>{t('common.team')}</th><th>{t('admin.memberType')}</th><th>{t('admin.role')}</th><th>{t('common.status')}</th><th>{t('common.actions')}</th></tr></thead>
            <tbody>
              {data.map((u) => (
                <tr key={u._id}>
                  <td data-label={t('common.name')}>
                    <div className="person-inline"><Avatar user={u} size={32} /><span><strong>{u.lastName} {u.firstName}</strong><br /><small>{u.email} · {u.authProvider === 'google' ? 'Google' : 'e-mail'}</small></span></div>
                    {u.requestMessage && u.status === 'pending' && <p className="request-msg">💬 {u.requestMessage}</p>}
                    <small className="muted">{fmtDate(u.createdAt)}</small>
                  </td>
                  <td data-label={t('common.team')}>
                    <select value={u.team?._id || ''} onChange={(e) => patch(u, { team: e.target.value })}>
                      <option value="">—</option>
                      {teams.map((tm) => <option key={tm._id} value={tm._id}>{tm.acronym || tm.name}</option>)}
                    </select>
                  </td>
                  <td data-label={t('admin.memberType')}>
                    <select value={u.memberType} onChange={(e) => patch(u, { memberType: e.target.value })}>
                      <option value="permanent">{t('members.permanent')}</option>
                      <option value="associate">{t('members.associate')}</option>
                    </select>
                    <select value={u.category} onChange={(e) => patch(u, { category: e.target.value })}>
                      {Object.keys(t('members.categories')).map((c) => <option key={c} value={c}>{t(`members.categories.${c}`)}</option>)}
                    </select>
                  </td>
                  <td data-label={t('admin.role')}>
                    <select value={u.role} disabled={u._id === me._id} onChange={(e) => patch(u, { role: e.target.value })}>
                      {['member', 'director', 'admin'].map((r) => <option key={r} value={r} disabled={r === 'admin' && me.role !== 'admin'}>{t(`admin.roles.${r}`)}</option>)}
                    </select>
                  </td>
                  <td data-label={t('common.status')}><span className={`tag status-${u.status}`}>{t(`admin.statuses.${u.status}`)}</span></td>
                  <td className="actions">
                    {u._id !== me._id && (
                      <>
                        {u.status === 'pending' && <><button className="btn btn-small" onClick={() => patch(u, { status: 'active' })}>✓ {t('admin.approve')}</button><button className="btn btn-small btn-ghost" onClick={() => patch(u, { status: 'rejected' })}>{t('admin.reject')}</button></>}
                        {u.status === 'active' && <button className="btn btn-small btn-ghost" onClick={() => patch(u, { status: 'disabled' })}>{t('admin.disable')}</button>}
                        {['disabled', 'rejected'].includes(u.status) && <button className="btn btn-small btn-ghost" onClick={() => patch(u, { status: 'active' })}>{t('admin.enable')}</button>}
                        <button className="btn btn-small btn-ghost" title="Nouveau lien d’activation / mot de passe" onClick={() => reinvite(u)}>🔗</button>
                        <button className="btn btn-small btn-danger" onClick={() => del(u)}>✕</button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {invite && <InviteModal onClose={() => setInvite(false)} onDone={reload} />}
    </>
  );
}

// ---------------- Équipes (création, renommage, fusion, archivage) ----------------
export function TeamsAdmin() {
  const { t } = useLang();
  const { data, loading, error, reload } = useFetch('/teams?all=1');
  const users = useFetch('/users');
  const [edit, setEdit] = useState(null);
  const [merge, setMerge] = useState(null);
  const [err, setErr] = useState(null);

  const refresh = () => { resetOptionCaches(); reload(); };
  const save = async (e) => {
    e.preventDefault();
    setErr(null);
    try {
      const body = { ...edit, leader: edit.leader?._id || edit.leader || '' , axes: (edit.axes || []).map((s) => s.trim()).filter(Boolean) };
      if (edit._id) await api.put(`/teams/${edit._id}`, body);
      else await api.post('/teams', body);
      setEdit(null);
      refresh();
    } catch (e2) {
      setErr(e2);
    }
  };
  const doMerge = async (targetId) => {
    if (!confirm('Fusionner ? Membres, publications et contenus seront rattachés à l’équipe cible.')) return;
    await api.post(`/teams/${merge._id}/merge`, { targetId }).catch((e) => alert(e.message));
    setMerge(null);
    refresh();
  };
  const archive = async (tm) => {
    if (!confirm(t('common.confirmDelete'))) return;
    const r = await api.del(`/teams/${tm._id}`).catch((e) => alert(e.message));
    if (r?.message) alert(r.message);
    refresh();
  };

  return (
    <>
      <div className="dash-head">
        <h1>{t('admin.teams')}</h1>
        <button className="btn" onClick={() => setEdit({ name: '', acronym: '', axes: [], active: true })}>+ {t('common.create')}</button>
      </div>
      <ErrorBox error={error} />
      {loading ? <Loader /> : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>{t('common.name')}</th><th>{t('teams.leader')}</th><th>{t('teams.members')}</th><th>{t('common.status')}</th><th>{t('common.actions')}</th></tr></thead>
            <tbody>
              {data.map((tm) => (
                <tr key={tm._id} className={tm.active ? '' : 'row-muted'}>
                  <td data-label={t('common.name')}><strong>{tm.acronym}</strong> — {tm.name}<br /><small className="muted">/equipes/{tm.slug}</small></td>
                  <td data-label={t('teams.leader')}>{tm.leader ? `${tm.leader.firstName} ${tm.leader.lastName}` : '—'}</td>
                  <td data-label={t('teams.members')}>{tm.memberCount}</td>
                  <td data-label={t('common.status')}>{tm.active ? '✅' : `🗄 ${t('admin.archived')}`}</td>
                  <td className="actions">
                    <button className="btn btn-small btn-ghost" onClick={() => setEdit({ ...tm })}>{t('common.edit')}</button>
                    {tm.active && <button className="btn btn-small btn-ghost" onClick={() => setMerge(tm)}>{t('admin.merge')}</button>}
                    {tm.active && <button className="btn btn-small btn-danger" onClick={() => archive(tm)}>{t('admin.archive')}</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {edit && (
        <Modal title={edit._id ? t('common.edit') : t('common.create')} onClose={() => setEdit(null)} wide>
          <form onSubmit={save} className="form-grid">
            <Field field={{ name: 'name', label: `${t('common.name')} (FR)`, required: true, full: true }} value={edit.name} onChange={(v) => setEdit({ ...edit, name: v })} />
            <Field field={{ name: 'name_en', label: `${t('common.name')} (EN)`, full: true }} value={edit.name_en} onChange={(v) => setEdit({ ...edit, name_en: v })} />
            <Field field={{ name: 'acronym', label: 'Acronyme' }} value={edit.acronym} onChange={(v) => setEdit({ ...edit, acronym: v })} />
            <Field field={{ name: 'slug', label: 'Adresse (slug)', help: 'Vide = déduit de l’acronyme' }} value={edit.slug} onChange={(v) => setEdit({ ...edit, slug: v })} />
            <label className="field"><span className="field-label">{t('teams.leader')}</span>
              <select value={edit.leader?._id || edit.leader || ''} onChange={(e) => setEdit({ ...edit, leader: e.target.value })}>
                <option value="">—</option>
                {(users.data || []).map((u) => <option key={u._id} value={u._id}>{u.lastName} {u.firstName}</option>)}
              </select>
            </label>
            <Field field={{ name: 'order', label: 'Ordre d’affichage', type: 'number' }} value={edit.order} onChange={(v) => setEdit({ ...edit, order: v })} />
            <Field field={{ name: 'summary', label: 'Résumé (FR)', type: 'textarea', full: true }} value={edit.summary} onChange={(v) => setEdit({ ...edit, summary: v })} />
            <Field field={{ name: 'axes', label: t('teams.axes'), type: 'tags', full: true }} value={edit.axes} onChange={(v) => setEdit({ ...edit, axes: v })} />
            {edit._id && <Field field={{ name: 'active', label: 'Active', type: 'checkbox' }} value={edit.active} onChange={(v) => setEdit({ ...edit, active: v })} />}
            <ErrorBox error={err} />
            <div className="form-actions field-full"><button className="btn">{t('common.save')}</button></div>
          </form>
        </Modal>
      )}
      {merge && (
        <Modal title={`${t('admin.merge')} (${merge.name})`} onClose={() => setMerge(null)}>
          <ul className="simple-list">
            {data.filter((x) => x.active && x._id !== merge._id).map((x) => (
              <li key={x._id}><button className="btn btn-ghost btn-block" onClick={() => doMerge(x._id)}>→ {x.name}</button></li>
            ))}
          </ul>
        </Modal>
      )}
    </>
  );
}

// ---------------- Messages de contact ----------------
export function Messages() {
  const { t, fmtDate } = useLang();
  const { data, loading, reload } = useFetch('/contact');
  const mark = async (m) => { await api.patch(`/contact/${m._id}`, { read: !m.read }); reload(); };
  const del = async (m) => { if (confirm(t('common.confirmDelete'))) { await api.del(`/contact/${m._id}`); reload(); } };
  return (
    <>
      <h1>{t('admin.messages')}</h1>
      {loading ? <Loader /> : !data.length ? <Empty /> : (
        <ul className="app-list">
          {data.map((m) => (
            <li key={m._id} className={`app-item ${m.read ? '' : 'unread'}`}>
              <div>
                <strong>{m.subject || '(sans objet)'}</strong> — {m.name} &lt;<a href={`mailto:${m.email}?subject=Re: ${encodeURIComponent(m.subject || '')}`}>{m.email}</a>&gt; <small className="muted">{fmtDate(m.createdAt)}</small>
                <p className="pre">{m.message}</p>
              </div>
              <div className="actions">
                <button className="btn btn-small btn-ghost" onClick={() => mark(m)}>{m.read ? 'Non lu' : 'Lu'}</button>
                <button className="btn btn-small btn-danger" onClick={() => del(m)}>✕</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

// ---------------- Réglages du site ----------------
export function SettingsPage() {
  const { t } = useLang();
  const { data, loading } = useFetch('/settings');
  const [s, setS] = useState(null);
  const [msg, setMsg] = useState(null);
  useEffect(() => { if (data) setS(data); }, [data]);
  if (loading || !s) return <Loader />;
  const fields = [
    ['acronym', 'Acronyme'], ['directorName', 'Directeur / Directrice'],
    ['labName', 'Nom du laboratoire (FR)', 'full'], ['labName_en', 'Lab name (EN)', 'full'],
    ['tagline', 'Accroche (FR)', 'full'], ['tagline_en', 'Tagline (EN)', 'full'],
    ['about', 'Présentation (FR)', 'textarea'], ['about_en', 'About (EN)', 'textarea'],
    ['mission', 'Mission (FR)', 'textarea'], ['mission_en', 'Mission (EN)', 'textarea'],
    ['address', 'Adresse', 'full'], ['email', 'E-mail'], ['phone', 'Téléphone'],
    ['mapEmbedUrl', 'URL d’intégration de carte (Google Maps / OpenStreetMap)', 'full']
  ];
  const save = async (e) => {
    e.preventDefault();
    await api.put('/settings', s);
    setMsg(t('common.saved'));
    setTimeout(() => setMsg(null), 2500);
  };
  return (
    <form onSubmit={save}>
      <div className="dash-head"><h1>{t('admin.settings')}</h1><button className="btn">{t('common.save')}</button></div>
      {msg && <div className="alert alert-success">{msg}</div>}
      <div className="panel form-grid">
        {fields.map(([k, label, kind]) => (
          <Field key={k} field={{ name: k, label, type: kind === 'textarea' ? 'textarea' : 'text', full: kind === 'full' }} value={s[k]} onChange={(v) => setS({ ...s, [k]: v })} />
        ))}
      </div>
    </form>
  );
}
