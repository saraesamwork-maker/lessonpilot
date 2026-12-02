import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { en, type Key } from './en';
import { ar } from './ar';
import { readJson, writeJson } from '../lib/storage';

export type Lang = 'ar' | 'en';
const DICT: Record<Lang, Record<Key, string>> = { en, ar };

type Ctx = { lang: Lang; dir: 'rtl' | 'ltr'; setLang: (l: Lang) => void; t: (k: Key, vars?: Record<string, string | number>) => string };
const I18n = createContext<Ctx | null>(null);

export function format(s: string, vars?: Record<string, string | number>) {
  return vars ? s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? `{${k}}`)) : s;
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => readJson<Lang>('lp.lang', 'ar'));
  const dir = lang === 'ar' ? 'rtl' : 'ltr';
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
    writeJson('lp.lang', lang);
  }, [lang, dir]);
  const value = useMemo<Ctx>(() => ({ lang, dir, setLang: setLangState, t: (k, vars) => format(DICT[lang][k] ?? k, vars) }), [lang, dir]);
  return <I18n.Provider value={value}>{children}</I18n.Provider>;
}

export function useI18n() {
  const c = useContext(I18n);
  if (!c) throw new Error('I18nProvider missing');
  return c;
}
