import { useState } from 'react';
import { api } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { useLang } from '../../context/LangContext';
import { useFetch, Loader, ErrorBox, Empty, Modal, PubItem } from '../../components/ui';
import { Field, useTeamsOptions } from '../../components/Form';

const blank = () => ({ title: '', authors: '', year: new Date().getFullYear(), type: 'article', venue: '', doi: '', url: '', volume: '', pages: '', abstract: '' });
const authorsToText = (a) => (Array.isArray(a) ? a.map((x) => x.name).join(', ') : a || '');

function PubForm({ initial, onSaved, onCancel }) {
  const { t } = useLang();
  const teams = useTeamsOptions();
  const [p, setP] = useState({ ...initial, authorsText: authorsToText(initial.authors), teams: (initial.teams || []).map((x) => x._id || x) });
  const [err, setErr] = useState(null);
  const set = (k) => (v) => setP((s) => ({ ...s, [k]: v }));

  const save = async (e) => {
    e.preventDefault();
    setErr(null);
    // on conserve les liens auteurs -> membres déjà connus
    const known = Object.fromEntries((initial.authors || []).filter((a) => a.user).map((a) => [a.name, a.user]));
    const authors = p.authorsText.split(',').map((n) => n.trim()).filter(Boolean).map((name) => ({ name, user: known[name]?._id || known[name] || null }));
    const body = { ...p, authors };
    delete body.authorsText;
    try {
      if (p._id) await api.put(`/publications/${p._id}`, body);
      else await api.post('/publications', body);
      onSaved();
    } catch (e2) {
      setErr(e2);
    }
  };

  const typeOpts = Object.keys(t('pubs.types')).map((k) => ({ value: k, label: t(`pubs.types.${k}`) }));
  return (
    <form onSubmit={save} className="form-grid">
      <Field field={{ name: 'title', label: t('space.itemTitle'), required: true, full: true }} value={p.title} onChange={set('title')} />
      <Field field={{ name: 'authorsText', label: t('common.author') + 's', required: true, full: true, help: t('space.authorsHelp') }} value={p.authorsText} onChange={set('authorsText')} />
      <Field field={{ name: 'year', label: t('common.year'), type: 'number', required: true }} value={p.year} onChange={set('year')} />
      <Field field={{ name: 'type', label: t('common.type'), type: 'select', options: typeOpts, required: true }} value={p.type} onChange={set('type')} />
      <Field field={{ name: 'venue', label: t('space.venue'), full: true }} value={p.venue} onChange={set('venue')} />
      <Field field={{ name: 'volume', label: 'Volume' }} value={p.volume} onChange={set('volume')} />
      <Field field={{ name: 'pages', label: 'Pages' }} value={p.pages} onChange={set('pages')} />
      <Field field={{ name: 'doi', label: 'DOI' }} value={p.doi} onChange={set('doi')} />
      <Field field={{ name: 'url', label: 'URL', type: 'url' }} value={p.url} onChange={set('url')} />
      <label className="field field-full"><span className="field-label">{t('nav.teams')}</span>
        <select multiple size={Math.min(5, teams.length || 1)} value={p.teams} onChange={(e) => set('teams')([...e.target.selectedOptions].map((o) => o.value))}>
          {teams.map((tm) => <option key={tm._id} value={tm._id}>{tm.name}</option>)}
        </select>
        <small className="field-help">Vide = déduites automatiquement des auteurs membres.</small>
      </label>
      <Field field={{ name: 'abstract', label: t('pubs.abstract'), type: 'textarea', full: true }} value={p.abstract} onChange={set('abstract')} />
      <ErrorBox error={err} />
      <div className="form-actions field-full">
        <button type="button" className="btn btn-ghost" onClick={onCancel}>{t('common.cancel')}</button>
        <button className="btn">{t('common.save')}</button>
      </div>
    </form>
  );
}

function DoiImport({ onPreview }) {
  const { t } = useLang();
  const [doi, setDoi] = useState('');
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);
  const go = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      onPreview(await api.post('/publications/import/doi', { doi }));
    } catch (e2) {
      setErr(e2);
    } finally {
      setBusy(false);
    }
  };
  return (
    <form onSubmit={go} className="form-stack">
      <label className="field"><span className="field-label">DOI</span><input value={doi} onChange={(e) => setDoi(e.target.value)} placeholder="10.1016/j.xxx.2024.01.001 ou https://doi.org/…" required /></label>
      <ErrorBox error={err} />
      <button className="btn" disabled={busy}>{busy ? '…' : t('space.preview')}</button>
    </form>
  );
}

function OrcidImport({ onDone }) {
  const { t } = useLang();
  const { user } = useAuth();
  const [orcid, setOrcid] = useState(user.links?.orcid || '');
  const [works, setWorks] = useState(null);
  const [sel, setSel] = useState({});
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      const w = await api.post('/publications/import/orcid', { orcid });
      setWorks(w);
      setSel(Object.fromEntries(w.map((x, i) => [i, !x.exists])));
    } catch (e2) {
      setErr(e2);
    } finally {
      setBusy(false);
    }
  };
  const save = async () => {
    setBusy(true);
    try {
      const r = await api.post('/publications/import/orcid/save', { works: works.filter((_, i) => sel[i]) });
      alert(`${r.created} publication(s) importée(s)`);
      onDone();
    } catch (e2) {
      setErr(e2);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="form-stack">
      <form onSubmit={load} className="row-inline">
        <input value={orcid} onChange={(e) => setOrcid(e.target.value)} placeholder="0000-0000-0000-0000" required />
        <button className="btn" disabled={busy}>{t('space.preview')}</button>
      </form>
      <ErrorBox error={err} />
      {works && (
        <>
          {!works.length ? <Empty /> : (
            <ul className="check-list">
              {works.map((w, i) => (
                <li key={i}>
                  <label>
                    <input type="checkbox" checked={!!sel[i]} disabled={w.exists} onChange={(e) => setSel({ ...sel, [i]: e.target.checked })} />
                    <span><strong>{w.title}</strong> <small>({w.year || '?'}{w.venue ? ', ' + w.venue : ''}){w.exists && ` — ${t('space.alreadyIn')}`}</small></span>
                  </label>
                </li>
              ))}
            </ul>
          )}
          <button className="btn" onClick={save} disabled={busy || !Object.values(sel).some(Boolean)}>{t('space.importSelected')}</button>
        </>
      )}
    </div>
  );
}

export default function MyPublications() {
  const { t } = useLang();
  const { data, loading, error, reload } = useFetch('/publications/mine');
  const [mode, setMode] = useState(null); // 'manual' | 'doi' | 'orcid' | {edit}
  const [draft, setDraft] = useState(null);

  const close = () => { setMode(null); setDraft(null); };
  const saved = () => { close(); reload(); };
  const remove = async (p) => {
    if (!confirm(t('common.confirmDelete'))) return;
    await api.del(`/publications/${p._id}`).catch((e) => alert(e.message));
    reload();
  };

  return (
    <>
      <div className="dash-head">
        <h1>{t('space.myPubs')}</h1>
        <div className="row-inline">
          <button className="btn" onClick={() => setMode('doi')}>{t('space.importDoi')}</button>
          <button className="btn btn-ghost" onClick={() => setMode('orcid')}>{t('space.importOrcid')}</button>
          <button className="btn btn-ghost" onClick={() => { setDraft(blank()); setMode('manual'); }}>{t('space.manual')}</button>
        </div>
      </div>
      <ErrorBox error={error} />
      {loading ? <Loader /> : !data.length ? <Empty /> : (
        <ul className="pub-list">
          {data.map((p) => (
            <div key={p._id} className="pub-row">
              <PubItem pub={p} />
              <div className="actions">
                <button className="btn btn-small btn-ghost" onClick={() => { setDraft(p); setMode('manual'); }}>{t('common.edit')}</button>
                <button className="btn btn-small btn-danger" onClick={() => remove(p)}>{t('common.delete')}</button>
              </div>
            </div>
          ))}
        </ul>
      )}

      {mode === 'doi' && !draft && <Modal title={t('space.importDoi')} onClose={close}><DoiImport onPreview={(d) => { setDraft(d); setMode('manual'); }} /></Modal>}
      {mode === 'orcid' && <Modal title={t('space.importOrcid')} onClose={close} wide><OrcidImport onDone={saved} /></Modal>}
      {mode === 'manual' && draft && <Modal title={draft._id ? t('common.edit') : t('space.manual')} onClose={close} wide><PubForm initial={draft} onSaved={saved} onCancel={close} /></Modal>}
    </>
  );
}
