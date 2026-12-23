import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiUrl, qs } from '../../api';
import { useLang } from '../../context/LangContext';
import { useAuth } from '../../context/AuthContext';
import { useFetch, Loader, ErrorBox, PageHeader, Avatar, PubItem, Empty } from '../../components/ui';
import { useTeamsOptions } from '../../components/Form';

export function MemberCard({ m, compact }) {
  const { t, tr } = useLang();
  return (
    <Link to={`/membres/${m._id}`} className={`member-card ${compact ? 'compact' : ''}`}>
      <Avatar user={m} size={compact ? 40 : 72} />
      <div>
        <strong>{m.firstName} {m.lastName}</strong>
        <small>{tr(m, 'grade') || t(`members.categories.${m.category}`)}</small>
        {!compact && m.team && <span className="tag tag-team">{m.team.acronym || m.team.name}</span>}
        {!compact && m.memberType === 'associate' && <span className="tag">{t('members.associate')}</span>}
      </div>
    </Link>
  );
}

export function MembersList() {
  const { t } = useLang();
  const teams = useTeamsOptions();
  const [f, setF] = useState({ q: '', team: '', memberType: '', category: '' });
  const { data, loading, error } = useFetch(`/users${qs(f)}`);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  return (
    <>
      <PageHeader title={t('members.title')} />
      <div className="container section">
        <div className="filters">
          <input placeholder={t('members.searchPh')} value={f.q} onChange={set('q')} />
          <select value={f.team} onChange={set('team')}>
            <option value="">{t('common.team')} : {t('common.allF')}</option>
            {teams.map((tm) => <option key={tm._id} value={tm._id}>{tm.acronym || tm.name}</option>)}
          </select>
          <select value={f.memberType} onChange={set('memberType')}>
            <option value="">{t('common.type')} : {t('common.all')}</option>
            <option value="permanent">{t('members.permanent')}</option>
            <option value="associate">{t('members.associate')}</option>
          </select>
          <select value={f.category} onChange={set('category')}>
            <option value="">—</option>
            {Object.keys(t('members.categories')).map((c) => <option key={c} value={c}>{t(`members.categories.${c}`)}</option>)}
          </select>
        </div>
        <ErrorBox error={error} />
        {loading ? <Loader /> : data.length ? <div className="grid grid-members">{data.map((m) => <MemberCard key={m._id} m={m} />)}</div> : <Empty />}
      </div>
    </>
  );
}

const LINK_LABELS = { orcid: 'ORCID', scholar: 'Google Scholar', researchgate: 'ResearchGate', dblp: 'DBLP', linkedin: 'LinkedIn', website: 'Site web' };
const linkHref = (k, v) => (k === 'orcid' && !/^https?:/.test(v) ? `https://orcid.org/${v}` : v);

export function MemberDetail() {
  const { id } = useParams();
  const { t, tr, lang } = useLang();
  const { user, isStaff } = useAuth();
  const { data: m, loading, error } = useFetch(`/users/${id}`);
  if (loading) return <Loader />;
  if (error) return <div className="container section"><div className="alert">{error.status === 403 ? t('members.restricted') : error.message}</div>{!user && <Link to="/connexion" className="btn">{t('nav.login')}</Link>}</div>;

  const links = Object.entries(m.links || {}).filter(([, v]) => v);
  const span = (a, b) => [a, b].filter(Boolean).join(' – ');

  return (
    <>
      <header className="page-header profile-header">
        <div className="container profile-head">
          <Avatar user={m} size={120} />
          <div>
            <h1>{m.firstName} {m.lastName}</h1>
            <p className="lead">{tr(m, 'grade') || t(`members.categories.${m.category}`)}</p>
            <div className="tags">
              {m.team && <Link to={`/equipes/${m.team.slug}`} className="tag tag-light">{m.team.name}</Link>}
              {m.ledTeams?.map((tm) => <span key={tm._id} className="tag tag-light">{t('teams.leader')} {tm.name}</span>)}
              {m.memberType === 'associate' && <span className="tag tag-light">{t('members.associate')}</span>}
            </div>
          </div>
          {user && (user._id === m._id || isStaff) && <div className="cv-buttons">
            <span>{t('members.cv')}</span>
            <a className="btn btn-light btn-small" href={apiUrl(`/users/${m._id}/cv?template=classic&lang=${lang}`)} target="_blank" rel="noreferrer">{t('members.cvClassic')}</a>
            <a className="btn btn-outline-light btn-small" href={apiUrl(`/users/${m._id}/cv?template=modern&lang=${lang}`)} target="_blank" rel="noreferrer">{t('members.cvModern')}</a>
          </div>}
        </div>
      </header>
      <div className="container section two-cols wide-left">
        <div>
          {tr(m, 'bio') && <p className="lead-text">{tr(m, 'bio')}</p>}
          {m.works?.length > 0 && (
            <>
              <h2>{t('members.works')}</h2>
              <ul className="timeline">
                {m.works.map((w) => (
                  <li key={w._id}>
                    <span className="tag">{t(`members.kinds.${w.kind}`)}</span> <strong>{w.title}</strong>{' '}
                    <small className="muted">({w.status === 'done' ? t('members.done') : t('members.ongoing')}{w.startYear ? `, ${span(w.startYear, w.endYear)}` : ''})</small>
                    {w.description && <p>{w.description}</p>}
                  </li>
                ))}
              </ul>
            </>
          )}
          <h2>{t('nav.publications')} ({m.publications.length})</h2>
          {m.publications.length ? <ul className="pub-list">{m.publications.map((p) => <PubItem key={p._id} pub={p} showTeams={false} />)}</ul> : <Empty />}
          {m.publications.length > 0 && <a className="btn btn-ghost btn-small" href={apiUrl(`/publications/export.bib?author=${m._id}`)}>{t('pubs.exportBib')}</a>}
        </div>
        <aside>
          {(m.email || m.phone || m.office) && (
            <div className="info-box">
              <h4>{t('members.contact')}</h4>
              {m.email && <p>✉️ <a href={`mailto:${m.email}`}>{m.email}</a></p>}
              {m.phone && <p>📞 {m.phone}</p>}
              {m.office && <p>🚪 {m.office}</p>}
            </div>
          )}
          {m.researchAreas?.length > 0 && (
            <div className="info-box">
              <h4>{t('members.areas')}</h4>
              <div className="tags">{m.researchAreas.map((a) => <span key={a} className="tag">{a}</span>)}</div>
            </div>
          )}
          {links.length > 0 && (
            <div className="info-box">
              <h4>{t('members.links')}</h4>
              <ul className="simple-list">{links.map(([k, v]) => <li key={k}><a href={linkHref(k, v)} target="_blank" rel="noreferrer">{LINK_LABELS[k] || k} ↗</a></li>)}</ul>
            </div>
          )}
          {['experience', 'education'].map((sec) => m[sec]?.length > 0 && (
            <div className="info-box" key={sec}>
              <h4>{t(`members.${sec}`)}</h4>
              <ul className="simple-list">{m[sec].map((e) => <li key={e._id}><strong>{e.title}</strong>{e.institution && ` — ${e.institution}`}<br /><small>{span(e.startYear, e.endYear)}</small></li>)}</ul>
            </div>
          ))}
        </aside>
      </div>
    </>
  );
}
