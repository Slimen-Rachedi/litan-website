import { useState } from 'react';
import { api, qs } from '../api';
import { useLang } from '../context/LangContext';
import { Field, cleanPayload } from './Form';
import { useFetch, Loader, ErrorBox, Empty, Modal } from './ui';

/**
 * Gestionnaire générique (liste + formulaire) pour les contenus éditoriaux.
 * La liste est filtrée côté serveur (?manage=1) selon les droits de l'utilisateur.
 */
export default function CrudManager({ endpoint, title, columns, fields, defaults = {}, query = {}, extraActions }) {
  const { t } = useLang();
  const { data, loading, error, reload } = useFetch(`${endpoint}${qs({ manage: 1, ...query })}`);
  const [editing, setEditing] = useState(null);
  const [err, setErr] = useState(null);
  const [saving, setSaving] = useState(false);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErr(null);
    try {
      const body = cleanPayload(fields, editing);
      if (editing._id) await api.put(`${endpoint}/${editing._id}`, body);
      else await api.post(endpoint, body);
      setEditing(null);
      reload();
    } catch (e2) {
      setErr(e2);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (item) => {
    if (!confirm(t('common.confirmDelete'))) return;
    try {
      await api.del(`${endpoint}/${item._id}`);
      reload();
    } catch (e2) {
      alert(e2.message);
    }
  };

  return (
    <section className="crud">
      <div className="crud-head">
        <h2>{title}</h2>
        <button className="btn" onClick={() => setEditing({ ...defaults })}>
          + {t('common.add')}
        </button>
      </div>
      <ErrorBox error={error} />
      {loading ? (
        <Loader />
      ) : !data?.length ? (
        <Empty />
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                {columns.map((c) => (
                  <th key={c.key}>{c.label}</th>
                ))}
                <th>{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {data.map((item) => (
                <tr key={item._id}>
                  {columns.map((c) => (
                    <td key={c.key} data-label={c.label}>
                      {c.render ? c.render(item) : item[c.key]}
                    </td>
                  ))}
                  <td className="actions">
                    {extraActions?.(item, reload)}
                    <button className="btn btn-small btn-ghost" onClick={() => setEditing({ ...item })}>
                      {t('common.edit')}
                    </button>
                    <button className="btn btn-small btn-danger" onClick={() => remove(item)}>
                      {t('common.delete')}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <Modal title={editing._id ? t('common.edit') : t('common.add')} onClose={() => setEditing(null)} wide>
          <form onSubmit={save} className="form-grid">
            {fields.map((f) => (
              <Field key={f.name} field={f} value={editing[f.name]} onChange={(v) => setEditing((s) => ({ ...s, [f.name]: v }))} />
            ))}
            <ErrorBox error={err} />
            <div className="form-actions field-full">
              <button type="button" className="btn btn-ghost" onClick={() => setEditing(null)}>
                {t('common.cancel')}
              </button>
              <button className="btn" disabled={saving}>
                {t('common.save')}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </section>
  );
}
