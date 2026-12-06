import { describe, expect, it } from 'vitest';
import { boundsAround, boundsForView, zoomFor } from '../lib/area';
import { lowDataState } from '../lib/low-data';

const KAMPALA: [number, number] = [0.3476, 32.5825];

describe('low-data choice', () => {
  it('follows the browser until the visitor chooses', () => {
    expect(lowDataState(null, false)).toBe('off');
    expect(lowDataState(null, true)).toBe('auto');
  });
  it('keeps the visitor choice over the browser setting', () => {
    expect(lowDataState('off', true)).toBe('off');
    expect(lowDataState('on', false)).toBe('on');
  });
  it('ignores a stored value it does not know', () => {
    expect(lowDataState('yes', false)).toBe('off');
  });
});

describe('area without a map', () => {
  const width = (b: { east: number; west: number }) => b.east - b.west;

  it('matches the web map scale around the centre', () => {
    const b = boundsAround(KAMPALA, 14, 256, 256);
    expect(width(b)).toBeCloseTo(360 / 2 ** 14, 6);
    expect((b.north + b.south) / 2).toBeCloseTo(KAMPALA[0], 6);
    expect(b.center).toEqual(KAMPALA);
  });

  it('finds the zoom again from the area', () => {
    expect(zoomFor(boundsAround(KAMPALA, 15, 375, 740), 375)).toBe(15);
  });

  it('widens a single building to a street-level view', () => {
    const b = boundsForView({ center: KAMPALA, bbox: [0.3475, 0.3477, 32.5824, 32.5826] }, 375, 740);
    expect(width(b)).toBeCloseTo(width(boundsAround(KAMPALA, 16, 375, 740)), 6);
  });

  it('narrows a whole district so the list is not refused as too large', () => {
    const b = boundsForView({ center: KAMPALA, bbox: [-0.5, 1.5, 31.5, 33.5] }, 1920, 1080);
    expect(width(b)).toBeCloseTo(width(boundsAround(KAMPALA, 14, 1920, 1080)), 6);
    expect(width(b)).toBeLessThan(0.5);
    expect(b.north - b.south).toBeLessThan(0.5);
  });
});
