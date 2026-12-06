// Low-data mode: no map images or review photos until asked, and no animations.
// The choice is kept on this device. Without one, it follows the browser's data-saving setting.
import { useSyncExternalStore } from 'react';

const KEY = 'lowData';

export type LowDataState = 'off' | 'on' | 'auto'; // auto: on because the browser asks to save data

export function lowDataState(saved: string | null, browserSaves: boolean): LowDataState {
  if (saved === 'on' || saved === 'off') return saved;
  return browserSaves ? 'auto' : 'off';
}

const listeners = new Set<() => void>();
let memory: string | null = null; // keeps the choice for this visit when storage is blocked

function read(): LowDataState {
  let saved = memory;
  try { saved = localStorage.getItem(KEY) ?? memory; } catch { /* storage blocked */ }
  // Not every browser tells us (Safari and Firefox do not).
  const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
  return lowDataState(saved, !!connection?.saveData);
}

export function setLowData(on: boolean) {
  memory = on ? 'on' : 'off';
  try { localStorage.setItem(KEY, memory); } catch { /* storage blocked */ }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener('storage', listener); // changed in another tab
  return () => { listeners.delete(listener); window.removeEventListener('storage', listener); };
}

// `low` is null until the browser has answered. Wait for it before downloading anything optional.
export function useLowData() {
  const state = useSyncExternalStore(subscribe, read, () => null);
  return { low: state === null ? null : state !== 'off', auto: state === 'auto' };
}
