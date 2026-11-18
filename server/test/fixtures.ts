/**
 * Completa el payload de las operaciones de prueba con los campos obligatorios de su esquema
 * (contracts/schemas). Así cada prueba solo escribe lo que le importa y el servidor sigue validando de verdad.
 */
const ANA = 'a1a1a1a1-0000-0000-0000-000000000001';

const DEFAULTS: Record<string, (accountId: string) => Record<string, unknown>> = {
  task: (who) => ({ title: 'Tarea', date: '2026-11-11', assigneeId: who, done: false }),
  calendarEvent: (who) => ({
    title: 'Evento', date: '2026-11-11', start: '10:00', end: '11:00', ownerId: who,
    audience: { household: true, roles: [], accounts: [], excluded: [], onlyMe: false },
  }),
  recipe: () => ({ name: 'Receta', servings: 2, minutes: 20, ingredients: [], steps: [], photoIds: [] }),
  shoppingItem: () => ({ name: 'Artículo', qty: 1, unit: 'ud', purchased: false, source: 'manual' }),
  meal: () => ({ date: '2026-11-11', slot: 'cena', title: 'Cena', servings: 2 }),
};

/** `accountId`: quien envía; por defecto es también el asignado o el dueño. */
export function withValidPayload<T extends Record<string, unknown>>(op: T, accountId: string = ANA): T {
  const make = DEFAULTS[op.entityType as string];
  if (!make || (op.action !== 'create' && op.action !== 'update')) return op;
  return { ...op, payload: { ...make(accountId), ...(op.payload as Record<string, unknown>) } };
}
