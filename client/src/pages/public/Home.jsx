import { Link } from 'react-router-dom';
import { useLang } from '../../context/LangContext';
import { useFetch, Loader, ErrorBox, Card, PubItem, Empty } from '../../components/ui';

export function EventDate({ date }) {
  const { lang } = useLang();
  const d = new Date(date);
  return (
    <div className="event-date">
      <span className="day">{d.getDate()}</span>
      <span className="month">{d.toLocaleDateString(lang === 'en' ? 'en-GB' : 'fr-FR', { month: 'short' })}</span>
    </div>
  );
}

export default function Home() {
  const { t, tr, fmtDate } = useLang();
  const { data, loading, error } = useFetch('/home');
  const teams = useFetch('/teams');

  if (loading) return <Loader />;
  if (error) return <div className="container"><ErrorBox error={error} /></div>;
  const { settings: s, news, publications, events, stats } = data;

  return (
    <>
      <section className="hero">
        <div className="container hero-inner">
          <div>
            <p className="eyebrow">{s.acronym} · ESTIN Béjaïa</p>
            <h1>{tr(s, 'labName')}</h1>
            <p className="lead">{tr(s, 'tagline')}</p>
            <div className="hero-actions">
              <Link to="/laboratoire" className="btn btn-light">{t('home.discover')}</Link>
              <Link to="/offres" className="btn btn-outline-light">{t('home.joinUs')}</Link>
            </div>
          </div>
          <div className="hero-stats">
            {['members', 'teams', 'publications', 'projects'].map((k) => (
              <div key={k} className="stat">
                <strong>{stats[k]}</strong>
                <span>{t(`home.stats.${k}`)}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <h2>{t('home.latestNews')}</h2>
            <Link to="/actualites">{t('common.seeAll')} →</Link>
          </div>
          {news.length ? (
            <div className="grid grid-3">
              {news.map((n) => (
                <Card key={n._id} to={`/actualites/${n._id}`} image={n.image} title={tr(n, 'title')} meta={`${fmtDate(n.date)}${n.team ? ' · ' + n.team.name : ''}`}>
                  <p>{tr(n, 'summary')}</p>
                </Card>
              ))}
            </div>
          ) : <Empty>{t('news.empty')}</Empty>}
        </div>
      </section>

      <section className="section section-alt">
        <div className="container two-cols">
          <div>
            <div className="section-head">
              <h2>{t('home.latestPubs')}</h2>
              <Link to="/publications">{t('common.seeAll')} →</Link>
            </div>
            <ul className="pub-list">{publications.map((p) => <PubItem key={p._id} pub={p} />)}</ul>
          </div>
          <aside>
            <div className="section-head">
              <h2>{t('home.upcoming')}</h2>
              <Link to="/agenda">{t('common.seeAll')} →</Link>
            </div>
            {events.length ? (
              <ul className="event-list">
                {events.map((e) => (
                  <li key={e._id} className="event-item">
                    <EventDate date={e.start} />
                    <div>
                      <span className="tag">{t(`events.types.${e.type}`)}</span>
                      <h4>{tr(e, 'title')}</h4>
                      {e.location && <small>📍 {e.location}</small>}
                    </div>
                  </li>
                ))}
              </ul>
            ) : <Empty />}
          </aside>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <h2>{t('home.ourTeams')}</h2>
            <Link to="/equipes">{t('common.seeAll')} →</Link>
          </div>
          <div className="grid grid-3">
            {(teams.data || []).map((tm) => (
              <Card key={tm._id} to={`/equipes/${tm.slug}`} title={tr(tm, 'name')} meta={tm.acronym}>
                <p className="clamp-3">{tr(tm, 'summary')}</p>
                <small className="muted">{t('teams.memberCount', { n: tm.memberCount })}</small>
              </Card>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
