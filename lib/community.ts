// Rules for our own data (reviews, confirmations, local facts), shared by the browser and the server.
import type { Translate } from './i18n';
import { tEn } from './i18n/english';
import type { AspectId, Category, Tally, Time } from './types';

export interface LocalFact {
  id: string;
  label: string;
  chip?: string;
  only?: Category[];
}

// Facts visitors need that OpenStreetMap rarely records. Ones with `chip` are offered as list filters.
export const LOCAL_FACTS: LocalFact[] = [
  { id: 'mobile_money', label: 'Takes Mobile Money', chip: 'Mobile Money' },
  { id: 'cash_only', label: 'Cash only' },
  { id: 'generator', label: 'Has backup power', chip: 'Backup power' },
  { id: 'wifi', label: 'Has Wi-Fi' },
  { id: 'safe_parking', label: 'Safe parking', chip: 'Safe parking' },
  { id: 'boda_access', label: 'Easy to reach by boda-boda' },
  { id: 'safe_after_dark', label: 'Feels safe after dark' },
  { id: 'english_menu', label: 'English menu', only: ['restaurants'] },
  { id: 'vegetarian', label: 'Vegetarian options', only: ['restaurants'] },
];
export const FACT_IDS = LOCAL_FACTS.map((f) => f.id);

// Optional ratings beside the overall one. db/schema.sql has a <id>_rating column for each.
export const ASPECTS: { id: AspectId; label: string; only?: Category[] }[] = [
  { id: 'service', label: 'Service' },
  { id: 'food', label: 'Food', only: ['restaurants', 'hotels'] },
  { id: 'value', label: 'Value' },
  { id: 'cleanliness', label: 'Cleanliness' },
];
export const aspectsFor = (category: Category) => ASPECTS.filter((a) => !a.only || a.only.includes(category));

// Database row -> { id: stars } for the ratings that were given.
export const aspectsOf = (row: Record<string, unknown>): Partial<Record<AspectId, number>> => Object.fromEntries(
  ASPECTS.map((a) => [a.id, row[`${a.id}_rating`]]).filter(([, stars]) => stars != null),
);

export const REPORT_REASONS = [
  { id: 'spam', label: 'Spam or advertising' },
  { id: 'abuse', label: 'Offensive or abusive' },
  { id: 'false', label: 'False or not about this place' },
  { id: 'private', label: 'Shares private information' },
];

export const HIDE_AFTER_REPORTS = 3; // a review or photo is hidden once this many people report it
export const MAX_PHOTOS = 3; // per review; db/schema.sql has the same limit
export const PHOTO_EDGE = 1600; // longest side in pixels
export const THUMB_EDGE = 320;
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
export const RECENT_DAYS = 90; // "closed" answers older than this are ignored
export const MAX_SAVED = 500; // saved places per person
export const MAX_LISTS = 20;
export const MAX_LIST_NAME = 60; // db/schema.sql has the same limit
export const MAX_IDS = 150;

// The name shown next to a review. Never the email address, and never a full family name.
export function publicName(
  { display_name: chosen, name }: { display_name?: string | null; name?: string | null } = {},
): string {
  if (chosen) return chosen;
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length || parts.some((p) => p.includes('@'))) return 'Visitor';
  return parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0]}.` : parts[0];
}

// A fact counts as confirmed when more people say yes than no.
export const confirmedFacts = (tally: Tally) => FACT_IDS.filter((id) => (tally[id]?.yes || 0) > (tally[id]?.no || 0));

export function timeAgo(when: Time, now = new Date(), t: Translate = tEn) {
  const days = Math.floor((now.getTime() - new Date(when).getTime()) / 86400000);
  if (days < 1) return t('time.today');
  if (days === 1) return t('time.yesterday');
  if (days < 30) return t('time.daysAgo', { n: days });
  if (days < 365) return days < 60 ? t('time.monthAgo') : t('time.monthsAgo', { n: Math.floor(days / 30) });
  return t('time.overYear');
}
