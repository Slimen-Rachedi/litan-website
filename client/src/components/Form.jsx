import { useEffect, useState } from 'react';
import { api, fileUrl, uploadImage } from '../api';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LangContext';

/** Valeur ISO -> valeur d'un <input type="date|datetime-local"> */
const toInput = (v, type) => {
  if (!v) return '';
  const d = new Date(v);
  if (isNaN(d)) return '';
  const pad = (n) => String(n).padStart(2, '0');
  const date = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  return type === 'datetime' ? `${date}T${pad(d.getHours())}:${pad(d.getMinutes())}` : date;
};

let teamsCache = null;
let usersCache = null;
export function useTeamsOptions() {
  const [teams, setTeams] = useState(teamsCache || []);
  useEffect(() => {
    if (!teamsCache) api.get('/teams').then((t) => setTeams((teamsCache = t))).catch(() => {});
  }, []);
  return teams;
}
export function resetOptionCaches() {
  teamsCache = null;
  usersCache = null;
}
function useUsersOptions() {
  const [users, setUsers] = useState(usersCache || []);
  useEffect(() => {
    if (!usersCache) api.get('/users').then((u) => setUsers((usersCache = u))).catch(() => {});
  }, []);
  return users;
}

export function ImageField({ value, onChange, multiple }) {
  const [busy, setBusy] = useState(false);
  const list = multiple ? value || [] : value ? [value] : [];
  const onFile = async (e) => {
    const files = [...e.target.files];
    if (!files.length) return;
    setBusy(true);
    try {
      const urls = [];
      for (const f of files) urls.push(await uploadImage(f));
      onChange(multiple ? [...list, ...urls] : urls[0]);
    } catch (err) {
      alert(err.message);
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };
  return (
    <div className="image-field">
      <div className="thumbs">
        {list.map((u, i) => (
          <div className="thumb" key={u + i}>
            <img src={fileUrl(u)} alt="" />
            <button type="button" className="btn-icon" onClick={() => onChange(multiple ? list.filter((_, j) => j !== i) : '')} aria-label="Retirer">
              ✕
            </button>
          </div>
        ))}
      </div>
      <input type="file" accept="image/*" multiple={multiple} onChange={onFile} disabled={busy} />
      {busy && <small>Envoi…</small>}
    </div>
  );
}

function TeamSelect({ value, onChange, restrict, allowEmpty }) {
  const { isStaff, ledTeams } = useAuth();
  const { t } = useLang();
  const teams = useTeamsOptions();
  const options = restrict && !isStaff ? ledTeams : teams;
  const current = value?._id || value || '';
  // Un responsable d'équipe sans choix vide : présélectionner sa première équipe
  useEffect(() => {
    if (!current && !(allowEmpty || isStaff) && options.length) onChange(options[0]._id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current, options.length]);
  return (
    <select value={value?._id || value || ''} onChange={(e) => onChange(e.target.value)}>
      {(allowEmpty || isStaff) && <option value="">{isStaff ? t('common.lab') : '—'}</option>}
      {options.map((tm) => (
        <option key={tm._id} value={tm._id}>
          {tm.name}
        </option>
      ))}
    </select>
  );
}

function UsersSelect({ value = [], onChange, single }) {
  const users = useUsersOptions();
  const ids = (single ? [value] : value).filter(Boolean).map((v) => v._id || v);
  if (single) {
    return (
      <select value={ids[0] || ''} onChange={(e) => onChange(e.target.value)}>
        <option value="">—</option>
        {users.map((u) => (
          <option key={u._id} value={u._id}>
            {u.lastName} {u.firstName}
          </option>
        ))}
      </select>
    );
  }
  return (
    <select multiple size={6} value={ids} onChange={(e) => onChange([...e.target.selectedOptions].map((o) => o.value))}>
      {users.map((u) => (
        <option key={u._id} value={u._id}>
          {u.lastName} {u.firstName}
        </option>
      ))}
    </select>
  );
}

function SpecsField({ value = [], onChange }) {
  const set = (i, k, v) => onChange(value.map((s, j) => (j === i ? { ...s, [k]: v } : s)));
  return (
    <div className="specs-field">
      {value.map((s, i) => (
        <div className="row-inline" key={i}>
          <input placeholder="Caractéristique" value={s.key || ''} onChange={(e) => set(i, 'key', e.target.value)} />
          <input placeholder="Valeur" value={s.value || ''} onChange={(e) => set(i, 'value', e.target.value)} />
          <button type="button" className="btn-icon" onClick={() => onChange(value.filter((_, j) => j !== i))}>
            ✕
          </button>
        </div>
      ))}
      <button type="button" className="btn btn-small btn-ghost" onClick={() => onChange([...value, { key: '', value: '' }])}>
        + Ajouter
      </button>
    </div>
  );
}

/** Rendu d'un champ selon sa description { name, label, type, options, required, help }. */
export function Field({ field, value, onChange }) {
  const { type = 'text', options = [], required, placeholder } = field;
  let input;
  switch (type) {
    case 'textarea':
      input = <textarea rows={field.rows || 5} value={value || ''} onChange={(e) => onChange(e.target.value)} required={required} placeholder={placeholder} />;
      break;
    case 'select':
      input = (
        <select value={value ?? ''} onChange={(e) => onChange(e.target.value)} required={required}>
          {!required && <option value="">—</option>}
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      );
      break;
    case 'checkbox':
      input = <input type="checkbox" checked={!!value} onChange={(e) => onChange(e.target.checked)} />;
      break;
    case 'number':
      input = <input type="number" value={value ?? ''} onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))} required={required} />;
      break;
    case 'date':
    case 'datetime':
      input = (
        <input
          type={type === 'date' ? 'date' : 'datetime-local'}
          value={toInput(value, type)}
          onChange={(e) => onChange(e.target.value ? new Date(e.target.value).toISOString() : '')}
          required={required}
        />
      );
      break;
    case 'tags':
      input = (
        <input
          value={Array.isArray(value) ? value.join(', ') : value || ''}
          onChange={(e) => onChange(e.target.value.split(',').map((s) => s.trimStart()))}
          placeholder={placeholder || 'séparés par des virgules'}
        />
      );
      break;
    case 'image':
      input = <ImageField value={value} onChange={onChange} />;
      break;
    case 'images':
      input = <ImageField value={value} onChange={onChange} multiple />;
      break;
    case 'team':
      input = <TeamSelect value={value} onChange={onChange} restrict={field.restrict} allowEmpty={field.allowEmpty} />;
      break;
    case 'users':
      input = <UsersSelect value={value} onChange={onChange} />;
      break;
    case 'user':
      input = <UsersSelect value={value} onChange={onChange} single />;
      break;
    case 'specs':
      input = <SpecsField value={value} onChange={onChange} />;
      break;
    default:
      input = <input type={type} value={value || ''} onChange={(e) => onChange(e.target.value)} required={required} placeholder={placeholder} />;
  }
  return (
    <label className={`field field-${type} ${field.full ? 'field-full' : ''}`}>
      <span className="field-label">
        {field.label}
        {required && ' *'}
      </span>
      {input}
      {field.help && <small className="field-help">{field.help}</small>}
    </label>
  );
}

/** Nettoie les tags (espaces / vides) avant envoi. */
export function cleanPayload(fields, data) {
  const out = { ...data };
  fields.forEach((f) => {
    if (f.type === 'tags' && Array.isArray(out[f.name])) out[f.name] = out[f.name].map((s) => s.trim()).filter(Boolean);
    if (['team', 'user'].includes(f.type) && out[f.name]?._id) out[f.name] = out[f.name]._id;
    if (f.type === 'users' && Array.isArray(out[f.name])) out[f.name] = out[f.name].map((u) => u._id || u);
  });
  return out;
}
