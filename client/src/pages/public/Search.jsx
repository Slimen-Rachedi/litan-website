import { Link, useSearchParams } from 'react-router-dom';
import { qs } from '../../api';
import { useLang } from '../../context/LangContext';
import { useFetch, Loader, PageHeader, PubItem, Empty } from '../../components/ui';
import { MemberCard } from './Members';

export default function Search() {
  const [params] = useSearchParams();
  const q = params.get('q') || '';
  const { t, tr } = useLang();
  const { data, loading } = useFetch(q.length >= 2 ? `/search${qs({ q })}` : null);
  const r = data?.results || {};

  const section = (key, label, render) =>
    r[key]?.length > 0 && (
      <section className="search-section" key={key}>
        <h2>{label} <small>({r[key].length})</small></h2>
        {render(r[key])}
      </section>
    );
  const simple = (path, field) => (items) => (
    <ul className="simple-list">{items.map((i) => <li key={i._id}><Link to={`${path}/${path === '/equipes' ? i.slug : i._id}`}>{tr(i, field)}</Link></li>)}</ul>
  );
  const total = Object.values(r).reduce((s, a) => s + a.length, 0);

  return (
    <>
      <PageHeader title={t('search.title')} subtitle={q.length >= 2 ? t('search.results', { q }) : t('search.min')} />
      <div className="container section">
        {loading ? <Loader /> : q.length >= 2 && !total ? <Empty /> : (
          <>
            {section('teams', t('nav.teams'), simple('/equipes', 'name'))}
            {section('members', t('nav.members'), (items) => <div className="grid grid-members">{items.map((m) => <MemberCard key={m._id} m={m} />)}</div>)}
            {section('publications', t('nav.publications'), (items) => <ul className="pub-list">{items.map((p) => <PubItem key={p._id} pub={p} showTeams={false} />)}</ul>)}
            {section('projects', t('nav.projects'), simple('/projets', 'title'))}
            {section('news', t('nav.news'), simple('/actualites', 'title'))}
            {section('events', t('nav.events'), (items) => <ul className="simple-list">{items.map((e) => <li key={e._id}><Link to="/agenda">{tr(e, 'title')}</Link></li>)}</ul>)}
            {section('equipment', t('nav.equipment'), simple('/equipements', 'name'))}
            {section('offers', t('nav.offers'), simple('/offres', 'title'))}
          </>
        )}
      </div>
    </>
  );
}
