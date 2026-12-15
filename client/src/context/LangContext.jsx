import { createContext, useContext, useEffect, useState } from 'react';
import fr from '../i18n/fr';
import en from '../i18n/en';

const DICTS = { fr, en };
const LangContext = createContext(null);

export function LangProvider({ children }) {
  const [lang, setLang] = useState(() => {
    try {
      return localStorage.getItem('litan_lang') || 'fr';
    } catch {
      return 'fr';
    }
  });

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem('litan_lang', lang);
    } catch {
      /* stockage indisponible */
    }
  }, [lang]);

  /** Traduction d'une clé d'interface : t('nav.home') */
  const t = (key, vars) => {
    const get = (d) => key.split('.').reduce((o, k) => (o ? o[k] : undefined), d);
    let s = get(DICTS[lang]) ?? get(fr) ?? key;
    if (vars && typeof s === 'string') Object.entries(vars).forEach(([k, v]) => (s = s.replace(`{${k}}`, v)));
    return s;
  };

  /** Contenu bilingue : tr(obj, 'title') renvoie obj.title_en en anglais s'il existe. */
  const tr = (obj, field) => {
    if (!obj) return '';
    if (lang === 'en' && obj[`${field}_en`] && (!Array.isArray(obj[`${field}_en`]) || obj[`${field}_en`].length)) return obj[`${field}_en`];
    return obj[field];
  };

  const fmtDate = (d, opts = { day: 'numeric', month: 'long', year: 'numeric' }) =>
    d ? new Date(d).toLocaleDateString(lang === 'en' ? 'en-GB' : 'fr-FR', opts) : '';

  return <LangContext.Provider value={{ lang, setLang, t, tr, fmtDate }}>{children}</LangContext.Provider>;
}

export const useLang = () => useContext(LangContext);
