import Fastify, { type FastifyServerOptions, type FastifyInstance, type FastifyReply, type FastifyRequest } from 'fastify';
import { validatePushRequest, validatePushResponse, validatePullResponse } from './schemas.ts';
import { processPush, type PushRequest } from './sync/push.ts';
import { getPull, type PullResponse } from './sync/pull.ts';
import type { Role } from './access.ts';
import { canSee, canWrite } from './access.ts';
import { stripJpegMetadata } from './attachments/strip.ts';
import { accountFromSession, registerAuth, type AuthDeps } from './auth/routes.ts';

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

const ALLOWED_MIMES = ['image/jpeg', 'image/png', 'image/heic'] as const;
const MAX_SIZE = 5242880;

/** Rol de la cuenta en el hogar, o null si no es miembro. */
async function memberRole(db: DB, accountId: string, householdId: string): Promise<Role | null> {
  const rows = (await db.query(
    `SELECT role FROM memberships WHERE account_id = $1 AND household_id = $2`,
    [accountId, householdId],
  )) as { role: string }[];
  return rows.length ? (rows[0].role as Role) : null;
}

/** Orígenes de la PWA admitidos por CORS: CORS_ORIGINS separados por comas o los de desarrollo. */
const DEFAULT_ORIGINS = ['http://localhost:5173', 'http://localhost:4173'];

export function buildApp({ db, minRetainedSeq = 0, corsOrigins, allowTestIdentity = process.env.ALLOW_TEST_IDENTITY === '1', auth }: { db: DB; minRetainedSeq?: number; corsOrigins?: string[]; allowTestIdentity?: boolean; auth?: Omit<AuthDeps, 'db'> }): FastifyInstance {
  const allowedOrigins = new Set(
    corsOrigins ?? (process.env.CORS_ORIGINS ? process.env.CORS_ORIGINS.split(',').map((o) => o.trim()) : DEFAULT_ORIGINS),
  );
  if (allowTestIdentity && process.env.NODE_ENV === 'production') {
    throw new Error('La identidad de prueba (ALLOW_TEST_IDENTITY) no se admite en producción.');
  }
  if (!allowTestIdentity && !auth) {
    throw new Error('Sin acceso configurado: pasa la configuración de acceso (CON-06) o ALLOW_TEST_IDENTITY=1 solo en local.');
  }
  // Detrás de un proxy, TRUST_PROXY = número de saltos de confianza, para que los límites usen la IP real (R-0001 F-0004).
  const hops = Number(process.env.TRUST_PROXY ?? 0);
  const serverOptions: FastifyServerOptions = { logger: process.env.LOG === '1', bodyLimit: MAX_SIZE };
  if (Number.isInteger(hops) && hops > 0) serverOptions.trustProxy = (_addr: string, i: number) => i < hops;
  const app = Fastify(serverOptions);

  app.setErrorHandler(async (err, request, reply) => {
    const code = (err as { statusCode?: unknown }).statusCode
    const status = typeof code === 'number' && code >= 400 && code < 500 ? code : 500
    if (status >= 500) request.log.error(err)
    await reply.status(status).send({ code: status >= 500 ? 'INTERNAL_ERROR' : 'BAD_REQUEST' })
  })

  app.decorate('db', db);

  // Las fotos llegan como binario; el resto de rutas sigue con JSON.
  app.addContentTypeParser(['image/jpeg', 'image/png', 'image/heic'], { parseAs: 'buffer' }, (_req, body, done) => {
    done(null, body);
  });

  // CORS: solo orígenes conocidos; la comprobación previa no necesita identidad.
  app.addHook('onRequest', async (request: FastifyRequest, reply: FastifyReply) => {
    const origin = request.headers.origin;
    if (origin && allowedOrigins.has(origin)) {
      reply.header('access-control-allow-origin', origin);
      reply.header('vary', 'Origin');
      reply.header('access-control-allow-credentials', 'true');
    }
  });
  app.options('*', async (request: FastifyRequest, reply: FastifyReply) => {
    const origin = request.headers.origin;
    if (origin && allowedOrigins.has(origin)) {
      reply.header('access-control-allow-methods', 'GET, POST, PUT, DELETE');
      reply.header('access-control-allow-headers', allowTestIdentity ? 'content-type, x-test-account' : 'content-type');
      reply.header('access-control-max-age', '600');
    }
    await reply.status(204).send();
  });

  if (auth) registerAuth(app, { ...auth, db });

  // Solo en pruebas locales: último correo enviado a una dirección (para leer códigos en las e2e).
  const sentMail = (auth?.mailer as { sent?: { to: string; subject: string; text: string }[] } | undefined)?.sent;
  if (allowTestIdentity && sentMail) {
    app.get('/test/last-mail', async (request, reply) => {
      const to = String((request.query as { to?: string }).to ?? '').toLowerCase();
      const mail = [...sentMail].reverse().find((m) => m.to === to);
      return mail ? reply.send(mail) : reply.status(404).send({ code: 'NOT_FOUND' });
    });
  }

  app.addHook('onRequest', async (request: FastifyRequest, reply: FastifyReply) => {
    if (request.url === '/health' || request.method === 'OPTIONS') return;

    // Con cookie, una petición que cambia datos solo se acepta desde un origen conocido (CSRF).
    const origin = request.headers.origin;
    if (request.method !== 'GET' && request.method !== 'HEAD' && origin && !allowedOrigins.has(origin)) {
      await reply.status(403).send({ code: 'FORBIDDEN_ORIGIN' });
      return;
    }
    if (request.url.startsWith('/auth/') || (allowTestIdentity && request.url.startsWith('/test/'))) return;

    let accountId: string | undefined;
    const testHeader = request.headers['x-test-account'] as string | undefined;
    if (allowTestIdentity && testHeader) {
      accountId = testHeader;
    } else if (auth) {
      accountId = (await accountFromSession(db, request))?.account.id;
    }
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

  // ── Attachment routes ──────────────────────────────────────────────────

  app.post('/attachments', async (request: FastifyRequest, reply: FastifyReply) => {
    const account = request.account as AccountRow;
    const body = request.body as unknown as Record<string, unknown>;
    
    // Validate required fields
    const attachmentId = body.attachmentId as string | undefined;
    const householdId = body.householdId as string | undefined;
    const recipeId = body.recipeId as string | undefined;
    const mime = body.mime as string | undefined;
    const size = body.size as number | undefined;

    if (!attachmentId || !UUID_RE.test(attachmentId)) {
      await reply.status(400).send({ code: 'VALIDATION_FAILED' });
      return;
    }
    if (!householdId || !UUID_RE.test(householdId)) {
      await reply.status(400).send({ code: 'VALIDATION_FAILED' });
      return;
    }
    if (!recipeId || !UUID_RE.test(recipeId)) {
      await reply.status(400).send({ code: 'VALIDATION_FAILED' });
      return;
    }
    if (!mime || !ALLOWED_MIMES.includes(mime as any)) {
      await reply.status(400).send({ code: 'VALIDATION_FAILED' });
      return;
    }
    if (typeof size !== 'number' || size < 1 || size > MAX_SIZE) {
      await reply.status(400).send({ code: 'VALIDATION_FAILED' });
      return;
    }

    // Sin membresía no se revela si la receta existe.
    const role = await memberRole(db, account.id, householdId);
    if (!role) {
      await reply.status(404).send({ code: 'NOT_FOUND' });
      return;
    }
    const viewer = { accountId: account.id, role };

    // Check recipe exists and viewer can see it
    const recipeRows = await db.query(
      `SELECT id, type, version, data FROM entities WHERE id = $1 AND household_id = $2 AND type = 'recipe' AND deleted = FALSE`,
      [recipeId, householdId]
    );
    if ((recipeRows as unknown[]).length === 0) {
      await reply.status(404).send({ code: 'NOT_FOUND' });
      return;
    }
    const recipe = recipeRows as { data: Record<string, unknown> }[];
    const entity = { type: 'recipe', data: recipe[0].data };

    if (!canSee(viewer, entity)) {
      await reply.status(404).send({ code: 'NOT_FOUND' });
      return;
    }
    if (!canWrite(viewer, entity, 'update')) {
      await reply.status(403).send({ code: 'FORBIDDEN' });
      return;
    }

    // Idempotent: if attachment already exists for same recipe, return current status
    const existingRows = await db.query(
      `SELECT status FROM attachments WHERE id = $1 AND recipe_id = $2`,
      [attachmentId, recipeId]
    );
    const existing = existingRows as { status: string }[];
    if (existing.length > 0) {
      return { attachmentId, status: existing[0].status };
    }

    // Check if id exists for a different recipe → conflict
    const otherRows = await db.query(
      `SELECT 1 FROM attachments WHERE id = $1`,
      [attachmentId]
    );
    if ((otherRows as unknown[]).length > 0) {
      await reply.status(409).send({ code: 'INVALID_OPERATION_REUSE' });
      return;
    }

    // Reserve the attachment
    await db.query(
      `INSERT INTO attachments (id, household_id, recipe_id, mime, size, status, created_by)
       VALUES ($1, $2, $3, $4, $5, 'uploading', $6)`,
      [attachmentId, householdId, recipeId, mime, size, account.id]
    );

    return { attachmentId, status: 'uploading' };
  });

  app.put('/attachments/:id/content', async (request: FastifyRequest, reply: FastifyReply) => {
    const account = request.account as AccountRow;
    const { id } = request.params as { id: string };
    const body = request.body as Buffer;
    
    if (!UUID_RE.test(id)) {
      await reply.status(400).send({ code: 'VALIDATION_FAILED' });
      return;
    }

    // Check attachment exists and viewer is the one who reserved it
    const attachmentRows = await db.query(
      `SELECT status, mime, size, created_by, household_id FROM attachments WHERE id = $1`,
      [id]
    );
    const attachments = attachmentRows as { status: string; mime: string; size: number; created_by: string; household_id: string }[];
    if (attachments.length === 0 || !(await memberRole(db, account.id, attachments[0].household_id))) {
      await reply.status(404).send({ code: 'NOT_FOUND' });
      return;
    }
    const attachment = attachments[0];

    // Only the creator can upload
    if (attachment.created_by !== account.id) {
      await reply.status(403).send({ code: 'FORBIDDEN' });
      return;
    }

    // If already available, idempotent — return 200 without changes
    if (attachment.status === 'available') {
      return { attachmentId: id, status: 'available' };
    }

    // Validate content-type matches reserved mime
    const contentType = request.headers['content-type'];
    if (contentType !== attachment.mime) {
      await reply.status(400).send({ code: 'VALIDATION_FAILED' });
      return;
    }

    // Validate size matches
    if (body.length !== attachment.size) {
      await reply.status(400).send({ code: 'VALIDATION_FAILED' });
      return;
    }

    // Validate file signature
    if (attachment.mime === 'image/jpeg') {
      if (body.length < 4 || body[0] !== 0xFF || body[1] !== 0xD8 || body[2] !== 0xFF) {
        await reply.status(400).send({ code: 'VALIDATION_FAILED' });
        return;
      }
    } else if (attachment.mime === 'image/png') {
      const PNG_SIG = Buffer.from([0x89, 0x50, 0x4E, 0x47]);
      if (body.length < 4 || !body.subarray(0, 4).equals(PNG_SIG)) {
        await reply.status(400).send({ code: 'VALIDATION_FAILED' });
        return;
      }
    } else if (attachment.mime === 'image/heic') {
      if (body.length < 8 || !Buffer.from('ftyp').equals(body.subarray(4, 8))) {
        await reply.status(400).send({ code: 'VALIDATION_FAILED' });
        return;
      }
    }

    // Quita la ubicación de los JPEG; un JPEG mal formado se rechaza.
    let content: Buffer | null = body;
    if (attachment.mime === 'image/jpeg') {
      content = stripJpegMetadata(body);
      if (!content) {
        await reply.status(400).send({ code: 'VALIDATION_FAILED' });
        return;
      }
    }

    // Save bytes and mark available
    await db.query(
      `UPDATE attachments SET bytes = $1, status = 'available' WHERE id = $2`,
      [content, id]
    );

    return { attachmentId: id, status: 'available' };
  });

  app.get('/attachments/:id', async (request: FastifyRequest, reply: FastifyReply) => {
    const account = request.account as AccountRow;
    const { id } = request.params as { id: string };
    
    if (!UUID_RE.test(id)) {
      await reply.status(404).send({ code: 'NOT_FOUND' });
      return;
    }

    const attachmentRows = await db.query(
      `SELECT a.bytes, a.mime, a.recipe_id, a.status, a.household_id, e.data
       FROM attachments a
       JOIN entities e ON e.id = a.recipe_id AND e.household_id = a.household_id AND e.type = 'recipe' AND e.deleted = FALSE
       WHERE a.id = $1`,
      [id]
    );
    const attachments = attachmentRows as { bytes: Buffer; mime: string; recipe_id: string; status: string; household_id: string; data: Record<string, unknown> }[];
    if (attachments.length === 0 || attachments[0].status !== 'available') {
      await reply.status(404).send({ code: 'NOT_FOUND' });
      return;
    }

    const attachment = attachments[0];

    // Verify account is a member of the household
    const role = await memberRole(db, account.id, attachment.household_id);
    if (!role) {
      await reply.status(404).send({ code: 'NOT_FOUND' });
      return;
    }
    const viewer = { accountId: account.id, role };

    const entity = { type: 'recipe', data: attachment.data };

    if (!canSee(viewer, entity)) {
      await reply.status(404).send({ code: 'NOT_FOUND' });
      return;
    }

    reply.header('x-content-type-options', 'nosniff');
    reply.header('content-security-policy', "default-src 'none'");
    reply.type(attachment.mime);
    return attachment.bytes;
  });

  return app;
}

declare module 'fastify' {
  interface FastifyRequest {
    account?: AccountRow;
  }
}
