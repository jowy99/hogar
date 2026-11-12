import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { openDb } from '../src/db.ts';
import { seed } from '../src/seed.ts';
import { buildApp } from '../src/app.ts';

// TASK-006 R3: rutinas y relevos (REQ-10, CON-03). Rotación Ana/Leo de lunes a viernes desde el lunes 9:
// lunes 9 Ana, martes 10 Leo, miércoles 11 Ana, jueves 12 Leo.
const HOGAR = '1a1a1a1a-0000-0000-0000-000000000001';
const ANA = 'a1a1a1a1-0000-0000-0000-000000000001';
const LEO = 'e1e1e1e1-0000-0000-0000-000000000003';
const NORA = 'e1e1e1e1-0000-0000-0000-000000000004';
const CARLA = 'c1c1c1c1-0000-0000-0000-000000000005';

type Result = { status: string; code?: string; version?: number };
type App = ReturnType<typeof buildApp>;

const routinePayload = (people: string[]) => ({
  title: 'Cocinar la cena', durationMin: 60, startDate: '2026-11-09',
  recurrence: { every: 'week', interval: 1, weekdays: [0, 1, 2, 3, 4] },
  assignment: { mode: 'rotating', people }, window: null, active: true,
});

async function op(app: App, account: string, o: { entityId: string; entityType: string; action: string; baseVersion: number | null; payload: object }): Promise<Result> {
  const operationId = randomUUID();
  const res = await app.inject({
    method: 'POST', url: '/sync/push',
    headers: { 'x-test-account': account, 'content-type': 'application/json' },
    body: { deviceId: 'd1', operations: [{ operationId, scopeId: HOGAR, dependsOn: [], createdAt: '2026-11-12T10:00:00.000Z', ...o }] },
  });
  return (JSON.parse(res.body) as { results: Record<string, Result> }).results[operationId];
}

async function setup() {
  const db = await openDb();
  await seed(db);
  const app = buildApp({ db });
  const routineId = randomUUID();
  const r = await op(app, ANA, { entityId: routineId, entityType: 'routine', action: 'create', baseVersion: null, payload: routinePayload([ANA, LEO]) });
  assert.equal(r.status, 'applied');
  const close = async () => { await app.close(); await db.close(); };
  return { app, routineId, close };
}

const swap = (routineId: string, date: string, from: string, to: string, extra: object = {}) => ({
  occurrence: { routineId, date }, from, to, acceptedByFrom: true, acceptedByTo: false,
  compensation: null, status: 'proposed', basedOnVersion: 1, ...extra,
});

async function propose(app: App, account: string, payload: object) {
  const id = randomUUID();
  const r = await op(app, account, { entityId: id, entityType: 'swap', action: 'create', baseVersion: null, payload });
  return { id, r };
}

test('R3-1 — un menor no crea rutinas; una rutina con alguien de otro hogar no vale', async () => {
  const { app, close } = await setup();
  assert.equal((await op(app, NORA, { entityId: randomUUID(), entityType: 'routine', action: 'create', baseVersion: null, payload: routinePayload([ANA, LEO]) })).code, 'FORBIDDEN');
  assert.equal((await op(app, ANA, { entityId: randomUUID(), entityType: 'routine', action: 'create', baseVersion: null, payload: routinePayload([ANA, CARLA]) })).code, 'VALIDATION_FAILED');
  await close();
});

test('R3-2 — AC-10: relevo sin deuda, Leo cede el martes y Ana lo acepta', async () => {
  const { app, routineId, close } = await setup();
  const p = swap(routineId, '2026-11-10', LEO, ANA);
  const { id, r } = await propose(app, LEO, p);
  assert.equal(r.status, 'applied');
  const c = await op(app, ANA, { entityId: id, entityType: 'swap', action: 'update', baseVersion: 1, payload: { ...p, acceptedByTo: true, status: 'confirmed' } });
  assert.equal(c.status, 'applied');
  const pull = await app.inject({ method: 'GET', url: `/sync/pull?householdId=${HOGAR}&deviceId=d1`, headers: { 'x-test-account': LEO } });
  const changes = (JSON.parse(pull.body) as { changes: { entityId: string; data: { status: string } }[] }).changes;
  assert.equal(changes.find((ch) => ch.entityId === id)?.data.status, 'confirmed');
  await close();
});

test('R3-3 — quien cede no puede aceptar en nombre de quien cubre', async () => {
  const { app, routineId, close } = await setup();
  const p = swap(routineId, '2026-11-10', LEO, ANA);
  const { id } = await propose(app, LEO, p);
  const r = await op(app, LEO, { entityId: id, entityType: 'swap', action: 'update', baseVersion: 1, payload: { ...p, acceptedByTo: true } });
  assert.equal(r.code, 'FORBIDDEN');
  await close();
});

test('R3-4 — no se cede un turno que no es tuyo', async () => {
  const { app, routineId, close } = await setup();
  const { r } = await propose(app, ANA, swap(routineId, '2026-11-10', ANA, LEO));
  assert.equal(r.code, 'VALIDATION_FAILED');
  await close();
});

test('R3-5 — intercambio con compensación: martes de Leo por miércoles de Ana', async () => {
  const { app, routineId, close } = await setup();
  const p = swap(routineId, '2026-11-10', LEO, ANA, { compensation: { routineId, date: '2026-11-11' } });
  const { id, r } = await propose(app, LEO, p);
  assert.equal(r.status, 'applied');
  const c = await op(app, ANA, { entityId: id, entityType: 'swap', action: 'update', baseVersion: 1, payload: { ...p, acceptedByTo: true, status: 'confirmed' } });
  assert.equal(c.status, 'applied');
  await close();
});

test('R3-6 — solo quien cede cancela su propuesta', async () => {
  const { app, routineId, close } = await setup();
  const p = swap(routineId, '2026-11-10', LEO, ANA);
  const { id } = await propose(app, LEO, p);
  assert.equal((await op(app, ANA, { entityId: id, entityType: 'swap', action: 'update', baseVersion: 1, payload: { ...p, status: 'cancelled' } })).code, 'FORBIDDEN');
  assert.equal((await op(app, LEO, { entityId: id, entityType: 'swap', action: 'update', baseVersion: 1, payload: { ...p, status: 'cancelled' } })).status, 'applied');
  await close();
});

test('R3-7 — un relevo no se borra', async () => {
  const { app, routineId, close } = await setup();
  const { id } = await propose(app, LEO, swap(routineId, '2026-11-10', LEO, ANA));
  assert.equal((await op(app, ANA, { entityId: id, entityType: 'swap', action: 'delete', baseVersion: 1, payload: {} })).code, 'FORBIDDEN');
  await close();
});

test('R3-8 — si el turno ya cambió de manos, el segundo relevo no se confirma', async () => {
  const { app, routineId, close } = await setup();
  const a = swap(routineId, '2026-11-10', LEO, ANA);
  const b = swap(routineId, '2026-11-10', LEO, NORA);
  const A = await propose(app, LEO, a);
  const B = await propose(app, LEO, b);
  assert.equal(A.r.status, 'applied');
  assert.equal(B.r.status, 'applied');
  assert.equal((await op(app, ANA, { entityId: A.id, entityType: 'swap', action: 'update', baseVersion: 1, payload: { ...a, acceptedByTo: true, status: 'confirmed' } })).status, 'applied');
  assert.equal((await op(app, NORA, { entityId: B.id, entityType: 'swap', action: 'update', baseVersion: 1, payload: { ...b, acceptedByTo: true, status: 'confirmed' } })).code, 'VALIDATION_FAILED');
  await close();
});
