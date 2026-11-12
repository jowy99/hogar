import Fastify, { type FastifyInstance, type FastifyReply, type FastifyRequest } from 'fastify';
import { validatePushRequest, validatePushResponse, validatePullResponse } from './schemas.ts';
import { processPush, type PushRequest } from './sync/push.ts';
import { getPull, type PullResponse } from './sync/pull.ts';
import type { Role } from './access.ts';

export interface DB {
  query(text: string, params?: unknown[]): Promise<unknown[]>;
  transaction<T>(fn: (tx: { query: (text: string, params?: unknown[]) => Promise<unknown[]> }) => Promise<T>): Promise<T>;
  close(): Promise<void>;
}

interface AccountRow {
  id: string;
  display_name: string;
  is_minor: boolean;
}

interface MembershipRow {
  account_id: string;
  household_id: string;
  role: string;
  name: string;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function buildApp({ db, minRetainedSeq = 0 }: { db: DB; minRetainedSeq?: number }): FastifyInstance {
  // La cabecera x-test-account es una identidad ficticia: nunca en producción (DEC-06 pendiente).
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Identidad de prueba desactivada en producción: falta proveedor de identidad (DEC-06).');
  }
  const app = Fastify({ logger: process.env.LOG === '1' });

  app.decorate('db', db);

  app.addHook('onRequest', async (request: FastifyRequest, reply: FastifyReply) => {
    if (request.url === '/health') return;

    const accountId = request.headers['x-test-account'] as string | undefined;
    if (!accountId || !UUID_RE.test(accountId)) {
      await reply.status(401).send({ code: 'UNAUTHENTICATED' });
      return;
    }

    const result = await db.query(
      'SELECT id, display_name, is_minor FROM accounts WHERE id = $1',
      [accountId]
    );
    const rows = result as AccountRow[];
    if (rows.length === 0) {
      await reply.status(401).send({ code: 'UNAUTHENTICATED' });
      return;
    }

    request.account = rows[0];
  });

  app.get('/health', async () => {
    return { ok: true, version: '0.1.0' };
  });

  app.get('/me', async (request: FastifyRequest) => {
    const account = request.account as AccountRow;

    const membershipsResult = await db.query(
      `SELECT m.account_id, m.household_id, m.role, h.name
       FROM memberships m
       JOIN households h ON h.id = m.household_id
       WHERE m.account_id = $1`,
      [account.id]
    );
    const memberships = membershipsResult as MembershipRow[];

    return {
      account: {
        id: account.id,
        displayName: account.display_name,
        isMinor: account.is_minor
      },
      memberships: memberships.map(m => ({
        householdId: m.household_id,
        householdName: m.name,
        role: m.role
      }))
    };
  });

  app.post('/sync/push', async (request: FastifyRequest, reply: FastifyReply) => {
    const account = request.account as AccountRow;
    const body = request.body as unknown as Record<string, unknown>;

    // Validate against push-request schema
    if (!validatePushRequest(body)) {
      const errors = validatePushRequest.errors;
      await reply.status(400).send({
        code: 'VALIDATION_FAILED',
        details: errors
      });
      return;
    }

    const result = await processPush(db, account.id, body.deviceId as string, body as unknown as PushRequest);

    // Validate response against push-response schema
    if (!validatePushResponse(result)) {
      await reply.status(500).send({ code: 'INTERNAL_ERROR' });
      return;
    }

    return { results: result.results };
  });

  app.get('/sync/pull', async (request: FastifyRequest, reply: FastifyReply) => {
    const account = request.account as AccountRow;
    const query = request.query as Record<string, string | undefined>;

    const householdId = query.householdId;
    const deviceId = query.deviceId;
    const cursor = query.cursor ?? null;

    if (!householdId || !UUID_RE.test(householdId)) {
      await reply.status(400).send({ code: 'VALIDATION_FAILED' });
      return;
    }
    if (!deviceId) {
      await reply.status(400).send({ code: 'VALIDATION_FAILED' });
      return;
    }

    // Verify account is a member of the household and resolve role
    const membershipRows = await db.query(
      `SELECT role FROM memberships WHERE account_id = $1 AND household_id = $2`,
      [account.id, householdId]
    );
    if ((membershipRows as unknown[]).length === 0) {
      await reply.status(404).send({ code: 'NOT_FOUND' });
      return;
    }
    const viewerRole = (membershipRows as { role: string }[])[0].role as Role;

    // Validate cursor: decode and check account/device match
    let cursorStr: string | null = cursor;
    if (cursorStr !== null) {
      try {
        const json = Buffer.from(cursorStr, 'base64url').toString('utf8');
        const parsed = JSON.parse(json) as { a: string; d: string; s: number };
        if (parsed.a !== account.id || parsed.d !== deviceId) {
          await reply.status(400).send({ code: 'VALIDATION_FAILED' });
          return;
        }
      } catch {
        await reply.status(400).send({ code: 'VALIDATION_FAILED' });
        return;
      }
    }

    let result: PullResponse;
    try {
      result = await getPull(db, householdId, deviceId, account.id, viewerRole, cursorStr, minRetainedSeq);
    } catch (err) {
      if (err instanceof Error && err.message === 'VALIDATION_FAILED') {
        await reply.status(400).send({ code: 'VALIDATION_FAILED' });
        return;
      }
      await reply.status(500).send({ code: 'INTERNAL_ERROR' });
      return;
    }

    if (!validatePullResponse(result)) {
      await reply.status(500).send({ code: 'INTERNAL_ERROR' });
      return;
    }

    return result;
  });

  app.delete('/households/:householdId/members/:accountId', async (request: FastifyRequest, reply: FastifyReply) => {
    const { householdId, accountId } = request.params as { householdId: string; accountId: string };
    const removerId = request.account!.id;

    // Verify remover is a member of the household
    const removerMemberships = await db.query(
      `SELECT role FROM memberships WHERE account_id = $1 AND household_id = $2`,
      [removerId, householdId]
    );
    const removerRows = removerMemberships as { role: string }[];
    if (removerRows.length === 0) {
      await reply.status(404).send({ code: 'NOT_FOUND' });
      return;
    }
    const removerRole = removerRows[0].role;

    // Only admins can remove members
    if (removerRole !== 'admin') {
      await reply.status(403).send({ code: 'FORBIDDEN' });
      return;
    }

    // Check if target is the last admin
    const adminCountRows = await db.query(
      `SELECT COUNT(*) as cnt FROM memberships WHERE household_id = $1 AND role = 'admin'`,
      [householdId]
    );
    const adminCount = (adminCountRows as { cnt: number }[])[0].cnt;

    // If target is admin and there's only one admin, prevent removal
    const targetIsAdminRows = await db.query(
      `SELECT role FROM memberships WHERE account_id = $1 AND household_id = $2`,
      [accountId, householdId]
    );
    const targetRows = targetIsAdminRows as { role: string }[];
    if (targetRows.length > 0 && targetRows[0].role === 'admin' && adminCount <= 1) {
      await reply.status(403).send({ code: 'FORBIDDEN', message: 'El hogar necesita al menos un administrador' });
      return;
    }

    // Remove the member
    await db.query(
      `DELETE FROM memberships WHERE account_id = $1 AND household_id = $2`,
      [accountId, householdId]
    );

    await reply.status(204).send();
  });

  return app;
}

declare module 'fastify' {
  interface FastifyRequest {
    account?: AccountRow;
  }
}
