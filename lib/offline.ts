// Areas and saved places kept on this device, so they can be read without signal.
// They live in the browser's Cache Storage, under their own name, and only the visitor's actions put anything there.
import { useSyncExternalStore } from 'react';
import type { Category, Favorite, Place, SavedList } from './types';

export interface Box { south: number; west: number; north: number; east: number }

export interface SavedArea {
  id: string;
  name: string;
  savedAt: string; // ISO time
  box: Box;
  places: Record<Category, Place[]>;
}

export const CATEGORY_IDS: Category[] = ['restaurants', 'hotels', 'attractions'];

const STORE = 'sika-saved';
const AREAS = '/__saved/areas';
const FAVORITES = '/__saved/favorites';

// ---- Pure helpers (tested) ----

const round = (n: number) => Math.round(n * 1000) / 1000;
export const areaId = (b: Box) => [b.south, b.west, b.north, b.east].map(round).join(',');

export const overlaps = (a: Box, b: Box) => a.south < b.north && a.north > b.south && a.west < b.east && a.east > b.west;
const inside = (b: Box, p: { lat: number; lng: number }) => p.lat >= b.south && p.lat <= b.north && p.lng >= b.west && p.lng <= b.east;

// The saved places of one kind inside `box`, from every saved area that touches it.
// null when no saved area touches it. `savedAt` is the oldest save used.
export function placesFromAreas(areas: SavedArea[], type: Category, box: Box): { places: Place[]; savedAt: string } | null {
  const used = areas.filter((a) => overlaps(a.box, box));
  if (!used.length) return null;
  const byId = new Map<string, Place>();
  for (const area of used) {
    for (const p of area.places[type] ?? []) if (inside(box, p)) byId.set(p.id, p);
  }
  const savedAt = used.map((a) => a.savedAt).sort()[0];
  return { places: [...byId.values()], savedAt };
}

// "6 Dec 2026", the same for everyone, so the text does not depend on the device's language.
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export function savedOn(iso: string) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? 'an earlier day' : `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export const countPlaces = (a: SavedArea) => CATEGORY_IDS.reduce((n, c) => n + (a.places[c]?.length ?? 0), 0);

// ---- Cache Storage ----

async function read<T>(path: string): Promise<T | null> {
  try {
    const cache = await caches.open(STORE);
    const res = await cache.match(path);
    return res ? ((await res.json()) as T) : null;
  } catch {
    return null; // storage blocked or unavailable
  }
}

async function write(path: string, value: unknown) {
  const cache = await caches.open(STORE);
  await cache.put(path, new Response(JSON.stringify(value), { headers: { 'Content-Type': 'application/json' } }));
}

const listeners = new Set<() => void>();
const changed = () => listeners.forEach((l) => l());

export const readAreas = async () => (await read<SavedArea[]>(AREAS)) ?? [];

export async function saveArea(area: SavedArea) {
  const rest = (await readAreas()).filter((a) => a.id !== area.id);
  await write(AREAS, [area, ...rest]);
  changed();
}

export async function deleteArea(id: string) {
  await write(AREAS, (await readAreas()).filter((a) => a.id !== id));
  changed();
}

// Downloads the three kinds of place for an area. Throws a sentence the visitor can read.
export async function downloadArea(box: Box, name: string): Promise<SavedArea> {
  const places = {} as Record<Category, Place[]>;
  for (const type of CATEGORY_IDS) {
    const q = new URLSearchParams({ type, south: String(box.south), west: String(box.west), north: String(box.north), east: String(box.east) });
    let res: Response;
    try {
      res = await fetch(`/api/places?${q}`);
    } catch {
      throw new Error('You need a connection to save an area.');
    }
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(body.error || 'Could not save this area. Try again in a moment.');
    places[type] = body.places;
  }
  return { id: areaId(box), name, savedAt: new Date().toISOString(), box, places };
}

// Saved places and lists of the signed-in person, so they can be read offline.
export interface SavedFavorites { userId: number; favorites: Favorite[]; lists: SavedList[]; savedAt: string }
export const readFavorites = () => read<SavedFavorites>(FAVORITES);
export const writeFavorites = (v: Omit<SavedFavorites, 'savedAt'>) => write(FAVORITES, { ...v, savedAt: new Date().toISOString() }).catch(() => {});
export async function clearFavorites() {
  try { await (await caches.open(STORE)).delete(FAVORITES); } catch { /* nothing to clear */ }
}

// Everything kept on this device by "Save this area" and the saved-places copy.
export async function deleteEverything() {
  try { await caches.delete(STORE); } catch { /* nothing to delete */ }
  changed();
}

export function onSavedChange(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

// ---- Connection ----

function subscribeOnline(listener: () => void) {
  window.addEventListener('online', listener);
  window.addEventListener('offline', listener);
  return () => { window.removeEventListener('online', listener); window.removeEventListener('offline', listener); };
}

// True on the server and until the browser says otherwise. Not every "online" is real (a weak signal still says yes).
export const useOnline = () => useSyncExternalStore(subscribeOnline, () => navigator.onLine, () => true);
