/** Actualités, agenda, projets, équipements, liens utiles. */
import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { fileUrl, qs } from '../../api';
import { useLang } from '../../context/LangContext';
import { useAuth } from '../../context/AuthContext';
import { useFetch, Loader, ErrorBox, PageHeader, Card, Empty, Avatar } from '../../components/ui';
import { EventDate } from './Home';

const Paragraphs = ({ text }) => (text || '').split(/\n{2,}|\n/).filter(Boolean).map((p, i) => <p key={i}>{p}</p>);

// ---------------- Actualités ----------------
export function NewsList() {
  const { t, tr, fmtDate } = useLang();
  const { data, loading, error } = useFetch('/news');
  return (
    <>
      <PageHeader title={t('news.title')} />
      <div className="container section">
        <ErrorBox error={error} />
        {loading ? <Loader /> : data.length ? (
          <div className="grid grid-3">
            {data.map((n) => <Card key={n._id} to={`/actualites/${n._id}`} image={n.image} title={tr(n, 'title')} meta={`${fmtDate(n.date)}${n.team ? ' · ' + n.team.name : ''}`}><p>{tr(n, 'summary')}</p></Card>)}
          </div>
        ) : <Empty>{t('news.empty')}</Empty>}
      </div>
    </>
  );
}

export function NewsDetail() {
  const { id } = useParams();
  const { t, tr, fmtDate } = useLang();
  const { data: n, loading, error } = useFetch(`/news/${id}`);
  if (loading) return <Loader />;
  if (error) return <div className="container section"><ErrorBox error={error} /></div>;
  return (
    <article className="container section narrow">
      <Link to="/actualites">← {t('news.title')}</Link>
      <p className="card-meta mt">{fmtDate(n.date)}{n.team && <> · <Link to={`/equipes/${n.team.slug}`}>{n.team.name}</Link></>}</p>
      <h1>{tr(n, 'title')}</h1>
      {n.image && <img className="hero-img" src={fileUrl(n.image)} alt="" />}
      {tr(n, 'summary') && <p className="lead-text">{tr(n, 'summary')}</p>}
      <div className="prose"><Paragraphs text={tr(n, 'content')} /></div>
    </article>
  );
}

// ---------------- Agenda ----------------
export function Events() {
  const { t, tr, lang, fmtDate } = useLang();
  const [tab, setTab] = useState('upcoming');
  const [type, setType] = useState('');
  const { data, loading, error } = useFetch(`/events${qs({ type, limit: 200 })}`);

  const groups = useMemo(() => {
    if (!data) return [];
    const now = new Date(new Date().setHours(0, 0, 0, 0));
    const list = data.filter((e) => (tab === 'upcoming' ? new Date(e.end || e.start) >= now : new Date(e.end || e.start) < now));
    if (tab === 'past') list.reverse();
    const map = new Map();
    list.forEach((e) => {
      const key = new Date(e.start).toLocaleDateString(lang === 'en' ? 'en-GB' : 'fr-FR', { month: 'long', year: 'numeric' });
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(e);
    });
    return [...map.entries()];
  }, [data, tab, lang]);

  return (
    <>
      <PageHeader title={t('events.title')} />
      <div className="container section narrow">
        <div className="filters">
          <div className="tabs">
            {['upcoming', 'past'].map((k) => <button key={k} className={tab === k ? 'active' : ''} onClick={() => setTab(k)}>{t(`events.${k}`)}</button>)}
          </div>
          <select value={type} onChange={(e) => setType(e.target.value)}>
            <option value="">{t('common.type')} : {t('common.all')}</option>
            {Object.keys(t('events.types')).map((k) => <option key={k} value={k}>{t(`events.types.${k}`)}</option>)}
          </select>
        </div>
        <ErrorBox error={error} />
        {loading ? <Loader /> : !groups.length ? <Empty /> : groups.map(([month, evs]) => (
          <section key={month} className="month-group">
            <h2 className="month-title">{month}</h2>
            <ul className="event-list">
              {evs.map((e) => (
                <li key={e._id} className="event-item large">
                  <EventDate date={e.start} />
                  <div>
                    <span className={`tag tag-${e.type}`}>{t(`events.types.${e.type}`)}</span>
                    {e.team && <Link className="tag tag-team" to={`/equipes/${e.team.slug}`}>{e.team.name}</Link>}
                    <h3>{tr(e, 'title')}</h3>
                    <p className="muted">
                      🕒 {fmtDate(e.start, { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}
                      {e.end && ` → ${fmtDate(e.end, { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}`}
                      {e.location && <> · 📍 {e.location}</>}
                      {e.speaker && <> · 🎤 {e.speaker}</>}
                    </p>
                    {tr(e, 'description') && <p>{tr(e, 'description')}</p>}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}

// ---------------- Projets ----------------
export function ProjectsList() {
  const { t, tr } = useLang();
  const [status, setStatus] = useState('');
  const { data, loading, error } = useFetch(`/projects${qs({ status })}`);
  return (
    <>
      <PageHeader title={t('projects.title')} />
      <div className="container section">
        <div className="filters"><div className="tabs">
          {['', 'ongoing', 'planned', 'done'].map((k) => <button key={k} className={status === k ? 'active' : ''} onClick={() => setStatus(k)}>{k ? t(`projects.status.${k}`) : t('common.all')}</button>)}
        </div></div>
        <ErrorBox error={error} />
        {loading ? <Loader /> : data.length ? (
          <div className="grid grid-3">
            {data.map((p) => (
              <Card key={p._id} to={`/projets/${p._id}`} image={p.image} title={tr(p, 'title')} meta={[p.acronym, t(`projects.status.${p.status}`), p.team?.acronym || p.team?.name].filter(Boolean).join(' · ')}>
                <p className="clamp-3">{tr(p, 'summary')}</p>
              </Card>
            ))}
          </div>
        ) : <Empty />}
      </div>
    </>
  );
}

export function ProjectDetail() {
  const { id } = useParams();
  const { t, tr, fmtDate } = useLang();
  const { data: p, loading, error } = useFetch(`/projects/${id}`);
  if (loading) return <Loader />;
  if (error) return <div className="container section"><ErrorBox error={error} /></div>;
  const y = (d) => fmtDate(d, { month: 'short', year: 'numeric' });
  return (
    <>
      <PageHeader title={tr(p, 'title')} subtitle={p.acronym} />
      <div className="container section two-cols wide-left">
        <div className="prose">
          {p.image && <img className="hero-img" src={fileUrl(p.image)} alt="" />}
          <p className="lead-text">{tr(p, 'summary')}</p>
          <Paragraphs text={tr(p, 'description')} />
        </div>
        <aside className="info-box">
          <p><strong>{t('common.status')}</strong><br />{t(`projects.status.${p.status}`)}</p>
          {p.team && <p><strong>{t('common.team')}</strong><br /><Link to={`/equipes/${p.team.slug}`}>{p.team.name}</Link></p>}
          {(p.startDate || p.endDate) && <p><strong>{t('projects.period')}</strong><br />{y(p.startDate)} – {p.endDate ? y(p.endDate) : '…'}</p>}
          {p.funding && <p><strong>{t('projects.funding')}</strong><br />{p.funding}</p>}
          {p.partners?.length > 0 && <p><strong>{t('projects.partners')}</strong><br />{p.partners.join(', ')}</p>}
          {p.url && <p><a href={p.url} target="_blank" rel="noreferrer">Site web ↗</a></p>}
          {p.members?.length > 0 && (
            <>
              <strong>{t('teams.members')}</strong>
              <div className="member-list-compact">
                {p.members.map((m) => <Link key={m._id} to={`/membres/${m._id}`} className="person-inline"><Avatar user={m} size={32} /> {m.firstName} {m.lastName}</Link>)}
              </div>
            </>
          )}
        </aside>
      </div>
    </>
  );
}

// ---------------- Équipements ----------------
function ReserveButton({ eq }) {
  const { t } = useLang();
  const { user } = useAuth();
  if (!eq.reservable) return null;
  if (!user) return <small className="muted">🔒 {t('equipment.reserveMembers')}</small>;
  if (!eq.reserveUrl) return <button className="btn btn-small" disabled title={t('equipment.reserveSoon')}>{t('equipment.reserve')}</button>;
  return <a className="btn btn-small" href={eq.reserveUrl} target="_blank" rel="noreferrer">{t('equipment.reserve')} ↗</a>;
}

export function EquipmentList() {
  const { t, tr } = useLang();
  const [category, setCategory] = useState('');
  const { data, loading, error } = useFetch(`/equipment${qs({ category })}`);
  return (
    <>
      <PageHeader title={t('equipment.title')} />
      <div className="container section">
        <div className="filters"><div className="tabs">
          {['', 'robot', 'drone', 'computing', 'iot', 'sensor', 'software', 'other'].map((k) => (
            <button key={k} className={category === k ? 'active' : ''} onClick={() => setCategory(k)}>{k ? t(`equipment.categories.${k}`) : t('common.all')}</button>
          ))}
        </div></div>
        <ErrorBox error={error} />
        {loading ? <Loader /> : data.length ? (
          <div className="grid grid-3">
            {data.map((e) => (
              <Card key={e._id} to={`/equipements/${e._id}`} image={e.photos?.[0]} title={tr(e, 'name')} meta={`${t(`equipment.categories.${e.category}`)}${e.team ? ' · ' + e.team.name : ''}`}>
                <p className="clamp-3">{tr(e, 'description')}</p>
              </Card>
            ))}
          </div>
        ) : <Empty />}
      </div>
    </>
  );
}

export function EquipmentDetail() {
  const { id } = useParams();
  const { t, tr } = useLang();
  const { data: e, loading, error } = useFetch(`/equipment/${id}`);
  const [photo, setPhoto] = useState(0);
  if (loading) return <Loader />;
  if (error) return <div className="container section"><ErrorBox error={error} /></div>;
  return (
    <>
      <PageHeader title={tr(e, 'name')} subtitle={t(`equipment.categories.${e.category}`)} />
      <div className="container section two-cols wide-left">
        <div>
          {e.photos?.length > 0 && (
            <div className="gallery">
              <img src={fileUrl(e.photos[photo])} alt="" className="gallery-main" />
              {e.photos.length > 1 && <div className="thumbs">{e.photos.map((p, i) => <button key={p} className={`thumb ${i === photo ? 'active' : ''}`} onClick={() => setPhoto(i)}><img src={fileUrl(p)} alt="" /></button>)}</div>}
            </div>
          )}
          <div className="prose"><Paragraphs text={tr(e, 'description')} /></div>
        </div>
        <aside className="info-box">
          {e.specs?.length > 0 && (
            <>
              <h4>{t('equipment.specs')}</h4>
              <table className="specs"><tbody>{e.specs.map((s, i) => <tr key={i}><th>{s.key}</th><td>{s.value}</td></tr>)}</tbody></table>
            </>
          )}
          <p><strong>{t('equipment.quantity')}</strong> : {e.quantity}</p>
          {e.location && <p><strong>{t('common.location')}</strong> : {e.location}</p>}
          {e.team && <p><strong>{t('common.team')}</strong> : <Link to={`/equipes/${e.team.slug}`}>{e.team.name}</Link></p>}
          <ReserveButton eq={e} />
        </aside>
      </div>
    </>
  );
}

// ---------------- Liens utiles ----------------
export function Links() {
  const { t, tr } = useLang();
  const { data, loading, error } = useFetch('/links');
  const groups = useMemo(() => {
    const m = new Map();
    (data || []).forEach((l) => {
      if (!m.has(l.category)) m.set(l.category, []);
      m.get(l.category).push(l);
    });
    return [...m.entries()];
  }, [data]);
  return (
    <>
      <PageHeader title={t('links.title')} />
      <div className="container section">
        <ErrorBox error={error} />
        {loading ? <Loader /> : !groups.length ? <Empty /> : (
          <div className="grid grid-2">
            {groups.map(([cat, links]) => (
              <section key={cat} className="info-box">
                <h3>{cat}</h3>
                <ul className="link-list">
                  {links.map((l) => (
                    <li key={l._id}>
                      <a href={l.url} target="_blank" rel="noreferrer">{tr(l, 'title')} ↗</a>
                      {l.visibility === 'internal' && <span className="tag">👥 {t('links.membersOnly')}</span>}
                      {tr(l, 'description') && <small>{tr(l, 'description')}</small>}
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
