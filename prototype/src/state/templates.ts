/** Plantillas de semana guardadas en este dispositivo. */

import type { WeekTemplate } from '../core/weekTemplate';

export interface SavedTemplate extends WeekTemplate {
  id: string;
  createdAt: string;
}

const KEY = 'plantillas-menu';

function readRaw(): unknown {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function loadTemplates(): SavedTemplate[] {
  const data = readRaw();
  if (!Array.isArray(data)) return [];
  return data.filter((t): t is SavedTemplate =>
    !!t && typeof t === 'object' && typeof t.id === 'string' && typeof t.name === 'string' && Array.isArray(t.meals));
}

export function saveTemplate(t: WeekTemplate): SavedTemplate {
  const entry: SavedTemplate = {
    ...t,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  };
  const list = loadTemplates();
  list.push(entry);
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // modo privado o lleno: no guarda, no rompe
  }
  return entry;
}

export function deleteTemplate(id: string): void {
  try {
    const list = loadTemplates().filter((t) => t.id !== id);
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // modo privado o lleno
  }
}
