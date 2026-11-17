export interface ShareTask {
  assigneeId: string;
  date: string;
  durationMin?: number;
  done: boolean;
}

export interface ShareTurn {
  assignee: string | null;
  date: string;
  durationMin: number;
}

export interface PersonShare {
  accountId: string;
  name: string;
  assignedMin: number;
  doneMin: number;
  pct: number;
}

export function fairShare(input: {
  members: { id: string; name: string }[];
  tasks: ShareTask[];
  turns: ShareTurn[];
  from: string;
  to: string;
  defaultMin?: number;
}): { people: PersonShare[]; totalMin: number; maxGapMin: number } {
  const { members, tasks, turns, from, to, defaultMin = 15 } = input;
  const memberIds = new Set(members.map((m) => m.id));

  const accountMinutes = new Map<string, number>();
  const accountDone = new Map<string, number>();

  for (const m of members) {
    accountMinutes.set(m.id, 0);
    accountDone.set(m.id, 0);
  }

  let totalMin = 0;

  for (const t of tasks) {
    if (t.date < from || t.date > to) continue;
    if (!memberIds.has(t.assigneeId)) continue;
    const mins = t.durationMin ?? defaultMin;
    accountMinutes.set(t.assigneeId, (accountMinutes.get(t.assigneeId) ?? 0) + mins);
    totalMin += mins;
    if (t.done) {
      accountDone.set(t.assigneeId, (accountDone.get(t.assigneeId) ?? 0) + mins);
    }
  }

  for (const tr of turns) {
    if (tr.date < from || tr.date > to) continue;
    if (tr.assignee == null) continue;
    if (!memberIds.has(tr.assignee)) continue;
    accountMinutes.set(tr.assignee, (accountMinutes.get(tr.assignee) ?? 0) + tr.durationMin);
    totalMin += tr.durationMin;
  }

  const people: PersonShare[] = members.map((m) => {
    const assignedMin = accountMinutes.get(m.id) ?? 0;
    const doneMin = accountDone.get(m.id) ?? 0;
    const pct = totalMin === 0 ? 0 : Math.round((assignedMin / totalMin) * 100);
    return { accountId: m.id, name: m.name, assignedMin, doneMin, pct };
  });

  people.sort((a, b) => {
    if (b.assignedMin !== a.assignedMin) return b.assignedMin - a.assignedMin;
    return a.name.localeCompare(b.name, 'es');
  });

  const mins = people.map((p) => p.assignedMin);
  const maxGapMin = mins.length === 0 ? 0 : Math.max(...mins) - Math.min(...mins);

  return { people, totalMin, maxGapMin };
}
