export interface Routine {
  title: string;
  durationMin: number;
  startDate: string;
  recurrence: { every: 'day' | 'week'; interval: number; weekdays: number[] };
  assignment: { mode: 'fixed' | 'voluntary' | 'rotating'; people: string[] };
  window: { from: string; to: string } | null;
  active: boolean;
}

export interface Swap {
  occurrence: { routineId: string; date: string };
  from: string;
  to: string;
  acceptedByFrom: boolean;
  acceptedByTo: boolean;
  compensation: { routineId: string; date: string } | null;
  status: 'proposed' | 'confirmed' | 'rejected' | 'cancelled';
  basedOnVersion: number;
}

export interface Occurrence {
  occurrenceId: string;
  routineId: string;
  date: string;
  index: number;
  assignee: string | null;
  swappedBy: string | null;
}

const MS_PER_DAY = 86400000;

function toDate(dateStr: string): Date {
  return new Date(dateStr + 'T00:00:00Z');
}

function toStr(d: Date): string {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
}

function dayOfWeek(d: Date): number {
  return (d.getUTCDay() + 6) % 7; // 0 = Monday
}

function daysBetween(a: string, b: string): number {
  return Math.round(
    (toDate(b).getTime() - toDate(a).getTime()) / MS_PER_DAY,
  );
}

function getMonday(d: Date): Date {
  const result = new Date(d.getTime());
  result.setUTCDate(result.getUTCDate() - dayOfWeek(result));
  return result;
}

/* ------------------------------------------------------------------ */
/*  occurrenceDates                                                    */
/* ------------------------------------------------------------------ */

export function occurrenceDates(
  r: Routine,
  from: string,
  to: string,
): { date: string; index: number }[] {
  if (!r.active) return [];

  const start = toDate(r.startDate);
  const fromD = toDate(from);
  const toD = toDate(to);
  const results: { date: string; index: number }[] = [];

  if (r.recurrence.every === 'day') {
    const totalDays = daysBetween(r.startDate, to);
    for (let d = 0; d <= totalDays; d++) {
      const date = new Date(start.getTime() + d * MS_PER_DAY);
      const ds = toStr(date);
      if (ds < from || ds > to) continue;
      if (d % r.recurrence.interval !== 0) continue;
      const index = d / r.recurrence.interval;
      results.push({ date: ds, index });
    }
  } else {
    // every === 'week'
    const startMonday = getMonday(start);
    const startMondayStr = toStr(startMonday);
    const toMonday = getMonday(toD);

    let index = 0;
    const weekMon = new Date(startMonday.getTime());
    while (weekMon.getTime() <= toMonday.getTime()) {
      const weekNum =
        Math.round(daysBetween(startMondayStr, toStr(weekMon)) / 7);

      if (weekNum % r.recurrence.interval === 0) {
        // En orden de calendario aunque los días vengan desordenados.
        for (const wd of [...r.recurrence.weekdays].sort((a, b) => a - b)) {
          const occDate = new Date(weekMon.getTime());
          occDate.setUTCDate(weekMon.getUTCDate() + wd);
          const ds = toStr(occDate);
          // Antes del inicio no hay ocurrencia ni cuenta para la rotación.
          if (occDate.getTime() < start.getTime()) continue;
          if (ds > to || ds < from) {
            index++;
            continue;
          }
          results.push({ date: ds, index });
          index++;
        }
      }

      weekMon.setUTCDate(weekMon.getUTCDate() + 7);
    }
  }

  return results;
}

/* ------------------------------------------------------------------ */
/*  baseAssignee                                                     */
/* ------------------------------------------------------------------ */

export function baseAssignee(r: Routine, index: number): string | null {
  if (r.assignment.mode === 'fixed') return r.assignment.people[0];
  if (r.assignment.mode === 'rotating')
    return r.assignment.people[index % r.assignment.people.length];
  return null; // voluntary
}

/* ------------------------------------------------------------------ */
/*  occurrences                                                      */
/* ------------------------------------------------------------------ */

export function occurrences(
  routineId: string,
  r: Routine,
  from: string,
  to: string,
  swaps: Swap[],
): Occurrence[] {
  const dates = occurrenceDates(r, from, to);

  const swapByDate = new Map<string, Swap>();
  const compByDate = new Map<string, Swap>();

  // Solo los relevos confirmados de ESTA rutina: un relevo de otra rutina el mismo día no la toca.
  for (const s of swaps) {
    if (s.status !== 'confirmed') continue;
    if (s.occurrence.routineId === routineId) swapByDate.set(s.occurrence.date, s);
    if (s.compensation && s.compensation.routineId === routineId) compByDate.set(s.compensation.date, s);
  }

  return dates.map(({ date, index }) => {
    const occId = `${routineId}:${date}`;
    const base = baseAssignee(r, index);

    const direct = swapByDate.get(date);
    if (direct) {
      return {
        occurrenceId: occId,
        routineId,
        date,
        index,
        assignee: direct.to,
        swappedBy: direct.from,
      };
    }

    const comp = compByDate.get(date);
    if (comp) {
      return {
        occurrenceId: occId,
        routineId,
        date,
        index,
        assignee: comp.from,
        swappedBy: comp.to,
      };
    }

    return { occurrenceId: occId, routineId, date, index, assignee: base, swappedBy: null };
  });
}

/* ------------------------------------------------------------------ */
/*  canConfirmSwap                                                   */
/* ------------------------------------------------------------------ */

export function canConfirmSwap(
  s: Swap,
  currentAssignee: string | null,
  routineVersion: number,
): { ok: true } | { ok: false; reason: string } {
  if (!s.acceptedByFrom || !s.acceptedByTo) {
    return {
      ok: false,
      reason: 'Faltan aceptaciones: hacen falta las dos personas.',
    };
  }
  if (currentAssignee !== s.from) {
    return { ok: false, reason: 'El turno ya no es de quien lo cede.' };
  }
  if (routineVersion !== s.basedOnVersion) {
    return {
      ok: false,
      reason: 'La rutina cambió desde que se propuso el relevo.',
    };
  }
  return { ok: true };
}
