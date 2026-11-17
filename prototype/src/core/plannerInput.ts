import type { CalendarEvent, Task, Routine } from './model';
import type { Occurrence } from './routines';
import type { PlannerRequest } from './planner';

/**
 * Hora de pared codificada como si fuera UTC («18:00» → «…T18:00:00.000Z»). El plan se calcula solo en el
 * dispositivo y en hora local del hogar (`timeZone`), así se evitan saltos por cambio de hora. No es un instante UTC real:
 * convertir siempre de vuelta con `fromIso`.
 */
export function toIso(date: string, time: string): string {
  return `${date}T${time}:00.000Z`;
}

export function fromIso(iso: string): { date: string; time: string } {
  const d = new Date(iso);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(d.getUTCDate()).padStart(2, '0');
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  return { date: `${y}-${m}-${dd}`, time: `${hh}:${mm}` };
}

export function weekDates(weekStart: string): string[] {
  const d = new Date(weekStart + 'T00:00:00');
  return Array.from({ length: 7 }, (_, i) => {
    const day = new Date(d);
    day.setDate(d.getDate() + i);
    const y = day.getFullYear();
    const m = String(day.getMonth() + 1).padStart(2, '0');
    const dd = String(day.getDate()).padStart(2, '0');
    return `${y}-${m}-${dd}`;
  });
}

export function buildPlannerRequest(
  input: PlannerInput,
): PlannerRequest {
  const {
    weekStart,
    timeZone,
    memberIds,
    events,
    tasks,
    turns,
    dayStart = '08:00',
    dayEnd = '22:00',
  } = input;

  const dates = weekDates(weekStart);
  const weekEnd = dates[6];

  // Disponibilidad por persona y día
  const availability: PlannerRequest['availability'] = [];

  for (const memberId of memberIds) {
    for (const date of dates) {
      const busyBlocks: { start: string; end: string }[] = [];

      // Eventos del owner
      for (const ev of events) {
        if (ev.ownerId !== memberId || ev.date !== date) continue;
        busyBlocks.push({ start: toIso(date, ev.start), end: toIso(date, ev.end) });
      }

      // Tareas con hora y no hechas
      for (const t of tasks) {
        if (
          t.assigneeId !== memberId ||
          t.date !== date ||
          !t.time ||
          t.durationMin == null ||
          t.done
        ) continue;
        busyBlocks.push({
          start: toIso(date, t.time),
          end: toIso(date, addMinutes(t.time, t.durationMin)),
        });
      }

      const gaps = freeGaps(date, busyBlocks, dayStart, dayEnd);
      for (const g of gaps) {
        availability.push({ accountId: memberId, ...g });
      }
    }
  }

  // Tareas: una por turno dentro de la semana
  const plannerTasks: PlannerRequest['tasks'] = [];

  for (const { routine, occurrence } of turns) {
    if (occurrence.date < weekStart || occurrence.date > weekEnd) continue;

    const task: PlannerRequest['tasks'][number] = {
      occurrenceId: occurrence.occurrenceId,
      durationMin: routine.durationMin,
      deadline: toIso(occurrence.date, dayEnd),
      version: routine.version,
    };

    if (routine.window) {
      task.window = {
        start: toIso(occurrence.date, routine.window.from),
        end: toIso(occurrence.date, routine.window.to),
      };
    } else {
      task.window = {
        start: toIso(occurrence.date, dayStart),
        end: toIso(occurrence.date, dayEnd),
      };
    }

    if (routine.assignment.mode === 'voluntary' || occurrence.assignee === null) {
      task.candidates = [...routine.assignment.people];
    } else {
      task.fixedAccountId = occurrence.assignee;
    }

    plannerTasks.push(task);
  }

  return { week: weekStart, timeZone, availability, tasks: plannerTasks };
}

function addMinutes(time: string, min: number): string {
  const [h, m] = time.split(':').map(Number);
  const total = h * 60 + m + min;
  const hh = String(Math.floor(total / 60) % 24).padStart(2, '0');
  const mm = String(total % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

function freeGaps(
  date: string,
  blocks: { start: string; end: string }[],
  dayStart: string,
  dayEnd: string,
): { start: string; end: string }[] {
  const dayFrom = Date.parse(toIso(date, dayStart));
  const dayTo = Date.parse(toIso(date, dayEnd));

  // Recortar al tramo del día y convertir a ms

  const clipped = blocks
    .map((b) => ({
      start: Math.max(Date.parse(b.start), dayFrom),
      end: Math.min(Date.parse(b.end), dayTo),
    }))
    .filter((b) => b.start < b.end);

  clipped.sort((a, b) => a.start - b.start);

  // Fusionar solapamientos
  const merged: { start: number; end: number }[] = [];
  for (const b of clipped) {
    const last = merged[merged.length - 1];
    if (last && b.start <= last.end) {
      last.end = Math.max(last.end, b.end);
    } else {
      merged.push(b);
    }
  }

  // Huecos libres (≥ 1 minuto)
  const gaps: { start: string; end: string }[] = [];
  let cursor = dayFrom;
  for (const block of merged) {
    if (block.start - cursor >= 60000) {
      gaps.push({
        start: new Date(cursor).toISOString(),
        end: new Date(block.start).toISOString(),
      });
    }
    cursor = Math.max(cursor, block.end);
  }
  if (dayTo - cursor >= 60000) {
    gaps.push({
      start: new Date(cursor).toISOString(),
      end: new Date(dayTo).toISOString(),
    });
  }

  return gaps;
}

export interface PlannerInput {
  weekStart: string;
  timeZone: string;
  memberIds: string[];
  events: CalendarEvent[];
  tasks: Task[];
  turns: { routine: Routine; occurrence: Occurrence }[];
  dayStart?: string;
  dayEnd?: string;
}
