// Languages, the translator and the language-dependent formatting. No React and no server code, so
// both the pages and the API routes can use it.
import type { en } from './messages/en';

export const LOCALES = ['en', 'sw', 'lg', 'ar'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'en';

export const isLocale = (v: unknown): v is Locale => (LOCALES as readonly string[]).includes(v as string);
export const asLocale = (v: unknown): Locale => (isLocale(v) ? v : DEFAULT_LOCALE);

export const DIRECTION: Record<Locale, 'ltr' | 'rtl'> = { en: 'ltr', sw: 'ltr', lg: 'ltr', ar: 'rtl' };
// Each language is named in itself, so a visitor can find theirs.
export const LANGUAGE_NAMES: Record<Locale, string> = { en: 'English', sw: 'Kiswahili', lg: 'Luganda', ar: 'العربية' };

// Languages offered in the switcher. Others work by address but are not shown until their wording is reviewed.
// Set NEXT_PUBLIC_LANGUAGES (for example "en,sw") when the site is built. In development all are shown.
export function offeredLocales(setting = process.env.NEXT_PUBLIC_LANGUAGES, production = process.env.NODE_ENV === 'production'): Locale[] {
  if (!setting) return production ? [DEFAULT_LOCALE] : [...LOCALES];
  const wanted = setting.split(',').map((s) => s.trim()).filter(isLocale);
  return wanted.length ? wanted : [DEFAULT_LOCALE];
}

// ---- Messages ----

const FORMS = /_(zero|one|two|few|many|other)$/;
type Stripped<K> = K extends `${infer B}_${'zero' | 'one' | 'two' | 'few' | 'many' | 'other'}` ? B : K;
// The names a screen can ask for. English is the master list; plural forms share one name.
export type MessageKey = Stripped<Exclude<keyof typeof en, `err.${string}`>>;
export type Messages = Record<string, string>;
export type Vars = Record<string, string | number>;

// Western digits in every language (Arabic included), so prices and times read the same everywhere.
export const numberLocale = (locale: Locale) => (locale === 'ar' ? 'ar-u-nu-latn' : locale);

const plurals = new Map<Locale, Intl.PluralRules>();
function pluralForm(locale: Locale, n: number) {
  if (!plurals.has(locale)) plurals.set(locale, new Intl.PluralRules(numberLocale(locale)));
  return plurals.get(locale)!.select(n);
}

function fill(text: string, vars?: Vars) {
  return vars ? text.replace(/\{(\w+)\}/g, (all, name) => (name in vars ? String(vars[name]) : all)) : text;
}

// `n` in the variables picks the plural form: "places_one", "places_few"... then "_other".
export function translate(messages: Messages, locale: Locale, key: MessageKey, vars?: Vars): string {
  let text = messages[key];
  if (text === undefined && typeof vars?.n === 'number') {
    text = messages[`${key}_${pluralForm(locale, vars.n)}`] ?? messages[`${key}_other`];
  }
  return fill(text ?? key, vars);
}

export type Translate = (key: MessageKey, vars?: Vars) => string;
export const translator = (messages: Messages, locale: Locale): Translate => (key, vars) => translate(messages, locale, key, vars);

// A sentence sent by our own server, in the visitor's language when we have it.
export const translateError = (messages: Messages, text: string) => messages[`err.${text}`] ?? text;

// Dates and numbers in the visitor's language, with Western digits.
export function formatDate(locale: Locale, iso: string, empty: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return empty;
  return new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : numberLocale(locale), { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(d);
}
