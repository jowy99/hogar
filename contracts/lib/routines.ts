export interface Routine {
  title: string;
  durationMin: number;
  startDate: string;
  /** Último día con turnos, incluido. Sin él, no termina. */
  endDate?: string;
  recurrence: { every: 'day' | 'week' | 'month'; interval: number; weekdays: number[]; /** Solo `month`: 1-31; si el mes es más corto, su último día. */ monthDay?: number };
  assignment: { mode: 'fixed' | 'voluntary' | 'rotating' | 'weekday'; people: string[]; /** Solo `weekday`: «0» lunes … «6» domingo. */ byWeekday?: Record<string, string> };
  window: { from: string; to: string } | null;
  /** Hora común; null o ausente = sin hora. */
  time?: string | null;
  /** Hora distinta en un día de la semana («0» lunes … «6» domingo); null = sin hora ese día. */
  times?: Record<string, string | null>;
  /** Cambios de un solo turno. */
  exceptions?: RoutineException[];
  active: boolean;
}

export interface RoutineException {
  date: string;
  skip?: boolean;
  time?: string | null;
  title?: string;
  durationMin?: number;
  assigneeId?: string;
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
  time: string | null;
  title: string;
  durationMin: number;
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
  const toD = toDate(to);
  const endDate = r.endDate ? toDate(r.endDate) : null;
  const results: { date: string; index: number }[] = [];

  if (r.recurrence.every === 'day') {
    const totalDays = daysBetween(r.startDate, to);
    for (let d = 0; d <= totalDays; d++) {
      const date = new Date(start.getTime() + d * MS_PER_DAY);
      const ds = toStr(date);
      if (ds < from || ds > to) continue;
      if (endDate && date > endDate) continue;
      if (d % r.recurrence.interval !== 0) continue;
      const index = d / r.recurrence.interval;
      results.push({ date: ds, index });
    }
  } else if (r.recurrence.every === 'week') {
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
          if (endDate && occDate > endDate) continue;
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
  } else {
    // every === 'month': día fijo; si el mes es más corto, su último día.
    const day = r.recurrence.monthDay ?? start.getUTCDate();
    let index = 0;
    for (let m = 0; ; m += r.recurrence.interval) {
      const last = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + m + 1, 0));
      const date = new Date(Date.UTC(last.getUTCFullYear(), last.getUTCMonth(), Math.min(day, last.getUTCDate())));
      const ds = toStr(date);
      if (ds > to || (r.endDate && ds > r.endDate)) break;
      // Antes del inicio no hay ocurrencia ni cuenta para la rotación.
      if (ds < r.startDate) continue;
      if (ds >= from) results.push({ date: ds, index });
      index++;
    }
  }

  return results;
}

/* ------------------------------------------------------------------ */
/*  baseAssignee                                                     */
/* ------------------------------------------------------------------ */

export function baseAssignee(
  r: Routine,
  index: number,
  dateStr?: string,
): string | null {
  if (r.assignment.mode === 'fixed') return r.assignment.people[0];
  if (r.assignment.mode === 'rotating')
    return r.assignment.people[index % r.assignment.people.length];
  if (r.assignment.mode === 'weekday' && dateStr) {
    const d = toDate(dateStr);
    const dow = String(dayOfWeek(d));
    return r.assignment.byWeekday?.[dow] ?? null;
  }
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

  const exceptions = new Map<string, RoutineException>();
  for (const ex of r.exceptions ?? []) {
    exceptions.set(ex.date, ex);
  }

  return dates.flatMap(({ date, index }): Occurrence[] => {
    const ex = exceptions.get(date);
    // Un turno quitado no aparece, pero la rotación de los demás no cambia.
    if (ex?.skip) return [];
    const wd = String(dayOfWeek(toDate(date)));
    const time = ex && 'time' in ex ? ex.time : r.times && wd in r.times ? r.times[wd] : r.time;
    const turn = {
      occurrenceId: `${routineId}:${date}`, routineId, date, index,
      time: time ?? null, title: ex?.title ?? r.title, durationMin: ex?.durationMin ?? r.durationMin,
    };
    const direct = swapByDate.get(date);
    if (direct) return [{ ...turn, assignee: direct.to, swappedBy: direct.from }];
    const comp = compByDate.get(date);
    if (comp) return [{ ...turn, assignee: comp.from, swappedBy: comp.to }];
    return [{ ...turn, assignee: ex?.assigneeId ?? baseAssignee(r, index, date), swappedBy: null }];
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

/* ------------------------------------------------------------------ */
/*  splitRoutine                                                     */
/* ------------------------------------------------------------------ */

export function splitRoutine(r: Routine, date: string): { before: Routine; after: Routine } {
  const shift = (d: string, n: number) => toStr(new Date(toDate(d).getTime() + n * MS_PER_DAY));
  const first = occurrenceDates(r, date, shift(date, 400))[0];
  const people = r.assignment.people;
  const turn = first && r.assignment.mode === 'rotating' ? first.index % people.length : 0;
  const ex = r.exceptions ?? [];
  return {
    before: { ...r, endDate: shift(date, -1), exceptions: ex.filter((x) => x.date < date) },
    after: {
      ...r,
      startDate: first?.date ?? date,
      // El día del mes se fija: si el primer turno cae en un mes corto, no se queda en su último día para siempre.
      ...(r.recurrence.every === 'month' ? { recurrence: { ...r.recurrence, monthDay: r.recurrence.monthDay ?? toDate(r.startDate).getUTCDate() } } : {}),
      assignment: { ...r.assignment, people: [...people.slice(turn), ...people.slice(0, turn)] },
      exceptions: ex.filter((x) => x.date >= date),
    },
  };
}
