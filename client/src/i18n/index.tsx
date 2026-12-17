import { createContext, type ReactNode, useCallback, useContext, useMemo, useState } from 'react';

/**
 * Tiny i18n. The English source string IS the key: `t('Sign in')`.
 * English renders as written; other languages look the string up in `./nl/*.ts`
 * (merged below) and fall back to English when missing.
 * Placeholders: `t('Hello {name}', { name })`.
 */

export const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'nl', label: 'Nederlands' },
] as const;

export type Lang = (typeof LANGUAGES)[number]['code'];
type Params = Record<string, string | number>;

const STORAGE_KEY = 'quizz:lang';

const dictionaries: Record<Exclude<Lang, 'en'>, Record<string, string>> = { nl: {} };
for (const mod of Object.values(
  import.meta.glob<{ default: Record<string, string> }>('./nl/*.ts', { eager: true }),
)) {
  Object.assign(dictionaries.nl, mod.default);
}

function isLang(v: unknown): v is Lang {
  return LANGUAGES.some((l) => l.code === v);
}

function detectLang(): Lang {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (isLang(saved)) return saved;
  } catch {
    /* storage blocked */
  }
  const nav = typeof navigator !== 'undefined' ? navigator.language.slice(0, 2) : 'en';
  return isLang(nav) ? nav : 'en';
}

let current: Lang = detectLang();
if (typeof document !== 'undefined') document.documentElement.lang = current;

function interpolate(s: string, params?: Params): string {
  if (!params) return s;
  return s.replace(/\{(\w+)\}/g, (m, k) => (k in params ? String(params[k]) : m));
}

/** Translate outside React (components should still call `useI18n()` so they re-render on change). */
export function translate(key: string, params?: Params): string {
  const dict = current === 'en' ? undefined : dictionaries[current];
  return interpolate(dict?.[key] ?? key, params);
}

/** Pick singular/plural by count; `{count}` is filled in. Both strings are keys. */
export function translatePlural(count: number, one: string, other: string, params?: Params) {
  return translate(count === 1 ? one : other, { count, ...params });
}

export function currentLang(): Lang {
  return current;
}

export const fmtNumber = (n: number) => n.toLocaleString(current);
export const fmtDate = (d: string | number | Date) => new Date(d).toLocaleDateString(current);
export const fmtDateTime = (d: string | number | Date) => new Date(d).toLocaleString(current);

interface I18nValue {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: typeof translate;
  tn: typeof translatePlural;
}

const I18nContext = createContext<I18nValue>({
  lang: current,
  setLang: () => {},
  t: translate,
  tn: translatePlural,
});

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(current);

  const setLang = useCallback((l: Lang) => {
    current = l; // set before re-render so module-level translate() sees it
    try {
      localStorage.setItem(STORAGE_KEY, l);
    } catch {
      /* storage blocked */
    }
    document.documentElement.lang = l;
    setLangState(l);
  }, []);

  // `lang` in deps gives t/tn a new identity per language so memoized children refresh.
  const value = useMemo<I18nValue>(
    () => ({
      lang,
      setLang,
      t: (k, p) => translate(k, p),
      tn: (n, o, m, p) => translatePlural(n, o, m, p),
    }),
    [lang, setLang],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  return useContext(I18nContext);
}
