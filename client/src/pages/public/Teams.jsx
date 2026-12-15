import { Link, Navigate, useParams } from 'react-router-dom';
import { useLang } from '../../context/LangContext';
import { useFetch, Loader, ErrorBox, PageHeader, Card, Avatar, PubItem, Empty } from '../../components/ui';
import { MemberCard } from './Members';

export function TeamsList() {
  const { t, tr } = useLang();
  const { data, loading, error } = useFetch('/teams');
  return (
    <>
      <PageHeader title={t('teams.title')} />
      <div className="container section">
        <ErrorBox error={error} />
        {loading ? <Loader /> : (
          <div className="grid grid-2">
            {data.map((tm) => (
              <Card key={tm._id} to={`/equipes/${tm.slug}`} image={tm.image} title={tr(tm, 'name')} meta={tm.acronym}
                footer={<>{tm.leader && <span><Avatar user={tm.leader} size={24} /> {tm.leader.firstName} {tm.leader.lastName}</span>}<span>{t('teams.memberCount', { n: tm.memberCount })}</span></>}>
                <p className="clamp-3">{tr(tm, 'summary')}</p>
                <div className="tags">{(tr(tm, 'axes') || []).map((a) => <span className="tag" key={a}>{a}</span>)}</div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

export function TeamDetail() {
  const { slug } = useParams();
  const { t, tr, fmtDate } = useLang();
  const { data: tm, loading, error } = useFetch(`/teams/${slug}`);
  if (loading) return <Loader />;
  if (error?.data?.redirect) return <Navigate to={`/equipes/${error.data.redirect}`} replace />;
  if (error) return <div className="container section"><ErrorBox error={error} /></div>;

  return (
    <>
      <PageHeader title={tr(tm, 'name')} subtitle={tm.acronym}>
        {tm.canEdit && <Link to={`/espace/equipe/${tm._id}`} className="btn btn-light btn-small">{t('teams.editTeam')}</Link>}
      </PageHeader>
      <div className="container section two-cols wide-left">
        <div>
          <p className="lead-text">{tr(tm, 'summary')}</p>
          <h2>{t('teams.axes')}</h2>
          <ul className="axes">{(tr(tm, 'axes') || []).map((a) => <li key={a}>{a}</li>)}</ul>

          <h2>{t('teams.publications')}</h2>
          {tm.publications.length ? <ul className="pub-list">{tm.publications.map((p) => <PubItem key={p._id} pub={p} showTeams={false} />)}</ul> : <Empty />}
          <Link to={`/publications?team=${tm._id}`}>{t('common.seeAll')} →</Link>

          {tm.projects.length > 0 && (
            <>
              <h2>{t('teams.projects')}</h2>
              <div className="grid grid-2">
                {tm.projects.map((p) => <Card key={p._id} to={`/projets/${p._id}`} title={tr(p, 'title')} meta={`${p.acronym || ''} · ${t(`projects.status.${p.status}`)}`}><p className="clamp-3">{tr(p, 'summary')}</p></Card>)}
              </div>
            </>
          )}
        </div>
        <aside>
          {tm.leader && (
            <div className="info-box">
              <h4>{t('teams.leader')}</h4>
              <Link to={`/membres/${tm.leader._id}`} className="person-inline"><Avatar user={tm.leader} size={44} /> <span>{tm.leader.firstName} {tm.leader.lastName}<br /><small>{tm.leader.grade}</small></span></Link>
            </div>
          )}
          <h3>{t('teams.members')} ({tm.members.length})</h3>
          <div className="member-list-compact">{tm.members.map((m) => <MemberCard key={m._id} m={m} compact />)}</div>
          {tm.news.length > 0 && (
            <>
              <h3>{t('teams.news')}</h3>
              <ul className="simple-list">{tm.news.map((n) => <li key={n._id}><Link to={`/actualites/${n._id}`}>{tr(n, 'title')}</Link><br /><small>{fmtDate(n.date)}</small></li>)}</ul>
            </>
          )}
        </aside>
      </div>
    </>
  );
}
