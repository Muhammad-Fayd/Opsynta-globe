import { useEffect, useState } from 'react';
import { getLang, subscribeLang, t, type Lang } from '../i18n';

/** Re-renders the caller whenever the UI language changes. */
export function useLang(): Lang {
  const [lang, setLang] = useState<Lang>(getLang());
  useEffect(() => subscribeLang(() => setLang(getLang())), []);
  return lang;
}

/** Convenience hook: re-renders on language change and returns `t`. */
export function useT(): typeof t {
  useLang();
  return t;
}
