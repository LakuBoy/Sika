import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MAX_LIST_NAME, MAX_LISTS, MAX_PHOTOS, MAX_SAVED } from '../lib/community';
import { MAX_QUESTION } from '../lib/ask';
import { DIRECTION, LOCALES, formatDate, offeredLocales, translate, translateError } from '../lib/i18n';
import { en } from '../lib/i18n/messages/en';
import { ar } from '../lib/i18n/messages/ar';
import { lg } from '../lib/i18n/messages/lg';
import { sw } from '../lib/i18n/messages/sw';

const walk = (dir: string): string[] => readdirSync(dir).flatMap((f) => {
  const p = join(dir, f);
  return statSync(p).isDirectory() ? (f === 'i18n' ? [] : walk(p)) : /\.(ts|tsx)$/.test(f) ? [p] : [];
});
const files = ['components', 'pages', 'lib'].flatMap(walk);
const source = (f: string) => readFileSync(f, 'utf8');

describe('translator', () => {
  const m = {
    'a.hello': 'Hello {name}', 'a.count_one': '{n} thing', 'a.count_other': '{n} things',
    'b.count_one': '{n} واحد', 'b.count_few': '{n} قليل', 'b.count_other': '{n} كثير',
  };
  it('fills in values', () => {
    expect(translate(m, 'en', 'a.hello' as never, { name: 'Amina' })).toBe('Hello Amina');
  });
  it('picks plural forms by language', () => {
    expect(translate(m, 'en', 'a.count' as never, { n: 1 })).toBe('1 thing');
    expect(translate(m, 'en', 'a.count' as never, { n: 5 })).toBe('5 things');
    expect(translate(m, 'ar', 'b.count' as never, { n: 3 })).toBe('3 قليل');
    expect(translate(m, 'ar', 'b.count' as never, { n: 100 })).toBe('100 كثير');
  });
  it('shows the name of a missing message and leaves unknown values alone', () => {
    expect(translate({}, 'en', 'x.y' as never)).toBe('x.y');
    expect(translate(m, 'en', 'a.hello' as never, {})).toBe('Hello {name}');
  });
  it('translates a server sentence, or leaves it', () => {
    expect(translateError({ 'err.Hi': 'Habari' }, 'Hi')).toBe('Habari');
    expect(translateError({}, 'Hi')).toBe('Hi');
  });
});

describe('languages', () => {
  it('knows which read right to left', () => {
    expect(LOCALES.filter((l) => DIRECTION[l] === 'rtl')).toEqual(['ar']);
  });
  it('offers only English on the live site unless told otherwise', () => {
    expect(offeredLocales(undefined, true)).toEqual(['en']);
    expect(offeredLocales(undefined, false)).toEqual([...LOCALES]);
    expect(offeredLocales('en, sw', true)).toEqual(['en', 'sw']);
    expect(offeredLocales('xx', true)).toEqual(['en']);
  });
  it('writes dates with Western digits in Arabic', () => {
    expect(formatDate('ar', '2026-12-06T10:00:00Z', '?')).toMatch(/^[\d\s\p{L}]+$/u);
    expect(formatDate('ar', '2026-12-06T10:00:00Z', '?')).toMatch(/\b6\b.*\b2026\b/);
  });
});

describe('wording lists', () => {
  const keys = Object.keys(en);
  const known = new Set(keys.map((k) => k.replace(/_(zero|one|two|few|many|other)$/, '')));

  it('has every message a screen asks for', () => {
    const missing: string[] = [];
    for (const f of files) {
      for (const m of source(f).matchAll(/\bt\(\s*'([\w.]+)'/g)) if (!known.has(m[1])) missing.push(`${f}: ${m[1]}`);
    }
    expect(missing).toEqual([]);
  });

  it('has every sentence our server sends', () => {
    const constants: Record<string, number> = { MAX_LISTS, MAX_SAVED, MAX_PHOTOS, MAX_LIST_NAME, MAX_QUESTION };
    const missing: string[] = [];
    for (const f of files.filter((x) => /lib[\\/](server|community-schemas|ask-parse|trip-parse|community-client)|pages[\\/]api/.test(x))) {
      const text = source(f);
      const found = [
        ...text.matchAll(/ApiError\(\s*\d+,\s*(['`])(.*?)\1/g),
        ...text.matchAll(/\{ error: (['`])(.*?)\1/g),
        ...text.matchAll(/\.(?:min|max|regex)\([^'`]*?,\s*(['`])(.*?)\1/g),
        ...text.matchAll(/new Error\((['`])(That photo[^'`]*|You need[^'`]*)\1/g),
      ];
      for (const m of found) {
        const sentence = m[2].replace(/\$\{(\w+)\}/g, (_, name) => String(constants[name] ?? `\${${name}}`));
        if (!(`err.${sentence}` in en)) missing.push(`${f}: ${sentence}`);
      }
    }
    expect(missing).toEqual([]);
  });

  it('only translates names that exist', () => {
    for (const [name, list] of Object.entries({ sw, lg, ar })) {
      const extra = Object.keys(list).filter((k) => !known.has(k.replace(/_(zero|one|two|few|many|other)$/, '')));
      expect(extra, `${name} has unknown names`).toEqual([]);
    }
  });

  it('keeps every {value} of English in a translation', () => {
    for (const [name, list] of Object.entries({ sw, lg, ar })) {
      for (const [k, v] of Object.entries(list)) {
        const base = k in en ? (en as Record<string, string>)[k] : (en as Record<string, string>)[`${k.replace(/_[a-z]+$/, '')}_other`];
        if (!base) continue;
        const want = [...base.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
        const got = [...v.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
        expect(got, `${name}: ${k}`).toEqual(want);
      }
    }
  });
  it('has every English entry in each drafted language', () => {
    for (const [name, list] of Object.entries({ sw, lg, ar })) {
      const missing = Object.keys(en).filter((k) => !(k in list));
      expect(missing, `${name} is missing entries`).toEqual([]);
    }
  });

  it('gives Arabic all six plural forms', () => {
    const bases = Object.keys(en).filter((k) => k.endsWith('_one')).map((k) => k.slice(0, -4));
    const missing = bases.flatMap((b) => ['zero', 'one', 'two', 'few', 'many', 'other'].map((f) => `${b}_${f}`)).filter((k) => !(k in ar));
    expect(missing).toEqual([]);
  });
});
