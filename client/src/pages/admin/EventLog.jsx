import { useState } from 'react';
import { qs } from '../../api';
import { useLang } from '../../context/LangContext';
import { useFetch, Loader, ErrorBox, Empty } from '../../components/ui';

const CATEGORIES = ['comptes', 'équipes', 'offres', 'recherche', 'contenus', 'contact', 'documents', 'administration'];

/** Journal des événements du bus (direction) : qui a fait quoi, quand. */
export default function EventLog() {
  const { t, fmtDate } = useLang();
  const [category, setCategory] = useState('');
  const { data, loading, error, reload } = useFetch(`/admin/events${qs({ category, limit: 200 })}`);

  return (
    <>
      <div className="dash-head">
        <h1>{t('admin.journal')}</h1>
        <button className="btn btn-small btn-ghost" onClick={reload}>↻ {t('admin.refresh')}</button>
      </div>
      <p className="muted">{t('admin.journalHelp')}</p>
      <div className="tabs mb">
        <button className={!category ? 'active' : ''} onClick={() => setCategory('')}>{t('common.all')}</button>
        {CATEGORIES.map((c) => (
          <button key={c} className={category === c ? 'active' : ''} onClick={() => setCategory(c)}>{c}</button>
        ))}
      </div>
      <ErrorBox error={error} />
      {loading ? <Loader /> : !data.items.length ? <Empty /> : (
        <>
          <p className="muted">{data.total} {t('admin.eventsCount')}</p>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>{t('common.date')}</th><th>{t('admin.event')}</th><th>{t('admin.actor')}</th><th>{t('admin.target')}</th></tr>
              </thead>
              <tbody>
                {data.items.map((e) => (
                  <tr key={e._id}>
                    <td data-label={t('common.date')} className="nowrap">{fmtDate(e.createdAt, { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' })}</td>
                    <td data-label={t('admin.event')}>
                      <span className={`tag evt-${e.category.normalize('NFD').replace(/[\u0300-\u036f]/g, '')}`}>{e.category}</span> {e.label}
                      <br /><code className="evt-type">{e.type}</code>
                    </td>
                    <td data-label={t('admin.actor')}>{e.actorName || '—'}</td>
                    <td data-label={t('admin.target')}>{e.target?.label || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}
