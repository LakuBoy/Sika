import { describe, expect, it } from 'vitest';
import { formatDate } from '../lib/i18n';
import { areaId, countPlaces, overlaps, placesFromAreas, type SavedArea } from '../lib/offline';
import type { Place } from '../lib/types';

const place = (id: string, lat: number, lng: number): Place => ({
  id, category: 'restaurants', name: id, kind: 'restaurant', lat, lng, cuisine: null, stars: null, phone: null, website: null,
  hours: null, features: { wifi: null, wheelchair: null, takeaway: null, outdoor: null, cards: null, delivery: null },
  charge: null, address: null,
});

const area = (id: string, box: SavedArea['box'], savedAt: string, restaurants: Place[]): SavedArea => ({
  id, name: id, savedAt, box, places: { restaurants, hotels: [], attractions: [] },
});

const A = area('a', { south: 0.3, west: 32.5, north: 0.4, east: 32.6 }, '2026-12-01T10:00:00Z', [place('node/1', 0.35, 32.55), place('node/2', 0.39, 32.59)]);
const B = area('b', { south: 0.35, west: 32.55, north: 0.45, east: 32.65 }, '2026-12-05T10:00:00Z', [place('node/2', 0.39, 32.59), place('node/3', 0.44, 32.64)]);

describe('saved areas', () => {
  it('gives one id to the same box', () => {
    expect(areaId({ south: 0.3, west: 32.5, north: 0.4, east: 32.6 })).toBe(areaId({ south: 0.3000001, west: 32.5, north: 0.4, east: 32.6 }));
  });

  it('knows when boxes touch', () => {
    expect(overlaps(A.box, B.box)).toBe(true);
    expect(overlaps(A.box, { south: 1, west: 33, north: 1.1, east: 33.1 })).toBe(false);
    expect(overlaps(A.box, { south: 0.4, west: 32.5, north: 0.5, east: 32.6 })).toBe(false); // edges only
  });

  it('is null when nothing saved covers the view', () => {
    expect(placesFromAreas([A, B], 'restaurants', { south: 1, west: 33, north: 1.1, east: 33.1 })).toBeNull();
    expect(placesFromAreas([], 'restaurants', A.box)).toBeNull();
  });

  it('keeps only places inside the view, once each, from every area that touches it', () => {
    const got = placesFromAreas([A, B], 'restaurants', { south: 0.3, west: 32.5, north: 0.45, east: 32.65 })!;
    expect(got.places.map((p) => p.id).sort()).toEqual(['node/1', 'node/2', 'node/3']);
    const small = placesFromAreas([A, B], 'restaurants', { south: 0.34, west: 32.54, north: 0.36, east: 32.56 })!;
    expect(small.places.map((p) => p.id)).toEqual(['node/1']);
  });

  it('reports the oldest save used', () => {
    expect(placesFromAreas([A, B], 'restaurants', { south: 0.3, west: 32.5, north: 0.45, east: 32.65 })!.savedAt).toBe(A.savedAt);
    expect(placesFromAreas([A, B], 'restaurants', { south: 0.42, west: 32.6, north: 0.44, east: 32.64 })!.savedAt).toBe(B.savedAt);
  });

  it('counts places and writes dates the same everywhere', () => {
    expect(countPlaces(A)).toBe(2);
    expect(formatDate('en', '2026-12-06T23:30:00Z', '?')).toBe('6 Dec 2026');
    expect(formatDate('ar', '2026-12-06T23:30:00Z', '?')).toMatch(/2026/);
    expect(formatDate('en', 'nonsense', 'an earlier day')).toBe('an earlier day');
  });
});
