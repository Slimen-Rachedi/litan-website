import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { api, apiUrl, qs } from '../../api';
import { useLang } from '../../context/LangContext';
import { useFetch, Loader, ErrorBox, PageHeader, PubItem, Empty, Tag } from '../../components/ui';
import { useTeamsOptions } from '../../components/Form';

export function PublicationsList() {
  const { t } = useLang();
  const teams = useTeamsOptions();
  const [params, setParams] = useSearchParams();
  const f = Object.fromEntries(['q', 'team', 'year', 'type', 'author', 'page'].map((k) => [k, params.get(k) || '']));
  const { data, loading, error } = useFetch(`/publications${qs({ ...f, limit: 20 })}`);
  const [q, setQ] = useState(f.q);

  const set = (k, v) => {
    const next = { ...f, [k]: v, page: k === 'page' ? v : '' };
    setParams(Object.fromEntries(Object.entries(next).filter(([, x]) => x)));
  };
  useEffect(() => {
    const id = setTimeout(() => q !== f.q && set('q', q), 350);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  return (
    <>
      <PageHeader title={t('pubs.title')}>
        <a className="btn btn-light btn-small" href={apiUrl(`/publications/export.bib${qs({ ...f, page: '' })}`)}>⬇ {t('pubs.exportBib')}</a>
      </PageHeader>
      <div className="container section">
        <div className="filters">
          <input placeholder={t('pubs.searchPh')} value={q} onChange={(e) => setQ(e.target.value)} />
          <select value={f.team} onChange={(e) => set('team', e.target.value)}>
            <option value="">{t('common.team')} : {t('common.allF')}</option>
            {teams.map((tm) => <option key={tm._id} value={tm._id}>{tm.acronym || tm.name}</option>)}
          </select>
          <select value={f.year} onChange={(e) => set('year', e.target.value)}>
            <option value="">{t('common.year')} : {t('common.allF')}</option>
            {(data?.years || []).map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
          <select value={f.type} onChange={(e) => set('type', e.target.value)}>
            <option value="">{t('common.type')} : {t('common.all')}</option>
            {Object.keys(t('pubs.types')).map((k) => <option key={k} value={k}>{t(`pubs.types.${k}`)}</option>)}
          </select>
          {f.author && <button className="btn btn-small btn-ghost" onClick={() => set('author', '')}>✕ {t('common.author')}</button>}
        </div>
        <ErrorBox error={error} />
        {loading ? <Loader /> : (
          <>
            <p className="muted">{t('pubs.count', { n: data.total })}</p>
            {data.items.length ? <ul className="pub-list">{data.items.map((p) => <PubItem key={p._id} pub={p} />)}</ul> : <Empty />}
            {data.pages > 1 && (
              <div className="pagination">
                {Array.from({ length: data.pages }, (_, i) => i + 1).map((n) => (
                  <button key={n} className={`btn btn-small ${n === data.page ? '' : 'btn-ghost'}`} onClick={() => set('page', String(n))}>{n}</button>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}

export function PublicationDetail() {
  const { id } = useParams();
  const { t } = useLang();
  const { data: p, loading, error } = useFetch(`/publications/${id}`);
  const { isStaff } = useAuth();
  const navigate = useNavigate();
  const [bib, setBib] = useState('');
  useEffect(() => {
    api.get(`/publications/${id}.bib`).then(setBib).catch(() => {});
  }, [id]);
  if (loading) return <Loader />;
  if (error) return <div className="container section"><ErrorBox error={error} /></div>;
  return (
    <div className="container section narrow">
      <Link to="/publications">← {t('pubs.title')}</Link>
      <div className="pub-meta mt"><Tag tone="tag-type">{t(`pubs.types.${p.type}`)}</Tag> <span>{p.year}</span>
        {p.teams.map((tm) => <Link key={tm._id} to={`/equipes/${tm.slug}`} className="tag tag-team">{tm.name}</Link>)}</div>
      <h1 className="pub-h1">{p.title}</h1>
      <p className="pub-authors big">
        {p.authors.map((a, i) => <span key={i}>{i > 0 && ', '}{a.user ? <Link to={`/membres/${a.user._id}`}>{a.name}</Link> : a.name}</span>)}
      </p>
      <p>{[p.venue, p.volume && `vol. ${p.volume}`, p.issue && `n° ${p.issue}`, p.pages && `pp. ${p.pages}`, p.publisher].filter(Boolean).join(', ')}</p>
      <p className="row-inline">
        {p.doi && <a className="btn btn-small" href={`https://doi.org/${p.doi}`} target="_blank" rel="noreferrer">DOI ↗</a>}
        {p.url && <a className="btn btn-small btn-ghost" href={p.url} target="_blank" rel="noreferrer">URL ↗</a>}
        {isStaff && <button className="btn btn-small btn-ghost" onClick={async () => { await api.patch(`/publications/${p._id}/hide`, { hidden: !p.hidden }); navigate('/publications'); }}>{p.hidden ? 'Réafficher' : 'Masquer'}</button>}
        {p.canEdit && <button className="btn btn-small btn-danger" onClick={async () => { if (confirm(t('common.confirmDelete'))) { await api.del(`/publications/${p._id}`); navigate('/publications'); } }}>{t('common.delete')}</button>}
      </p>
      {p.abstract && (<><h2>{t('pubs.abstract')}</h2><p className="prose">{p.abstract}</p></>)}
      {p.keywords?.length > 0 && <div className="tags">{p.keywords.map((k) => <span className="tag" key={k}>{k}</span>)}</div>}
      {bib && (<><h2>{t('pubs.bibtex')}</h2><pre className="code">{bib}</pre></>)}
    </div>
  );
}
