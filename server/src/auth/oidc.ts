import { jwtVerify, createRemoteJWKSet } from 'jose';

/* ── Types ─────────────────────────────────────────────────────────── */

export interface VerifiedIdentity {
  subject: string;
  email: string;
  emailVerified: boolean;
  name?: string;
  /** Claim `nonce` del token, si lo trae (F-0005). */
  nonce?: string;
}

export type IdTokenVerifier = (idToken: string) => Promise<VerifiedIdentity>;

/* ── Core verifier ─────────────────────────────────────────────────── */

export function createVerifier(
  opts: { issuer: string | string[]; audience: string; jwks: ReturnType<typeof createRemoteJWKSet> },
): IdTokenVerifier {
  return async (idToken: string): Promise<VerifiedIdentity> => {
    try {
      const { payload } = await jwtVerify(idToken, opts.jwks, {
        issuer: opts.issuer,
        audience: opts.audience,
        algorithms: ['RS256'],
        clockTolerance: 30,
      });

      const sub = payload.sub;
      const email = payload.email;

      if (typeof sub !== 'string' || sub.length === 0) {
        throw new Error('INVALID_TOKEN');
      }
      if (typeof email !== 'string' || email.length === 0) {
        throw new Error('INVALID_TOKEN');
      }
      // Con varios destinatarios, el token debe haberse emitido para esta app (OIDC Core 3.1.3.7).
      if (payload.azp !== undefined && payload.azp !== opts.audience) {
        throw new Error('INVALID_TOKEN');
      }

      const emailVerified = payload.email_verified === true || payload.email_verified === 'true';
      const name = typeof payload.name === 'string' ? payload.name : undefined;

      const nonce = typeof payload.nonce === 'string' ? payload.nonce : undefined;
      return { subject: sub, email, emailVerified, name, nonce };
    } catch {
      throw new Error('INVALID_TOKEN');
    }
  };
}

/* ── Google ────────────────────────────────────────────────────────── */

const googleJwks = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));

export function googleVerifier(clientId: string): IdTokenVerifier {
  return createVerifier({
    issuer: ['https://accounts.google.com', 'accounts.google.com'],
    audience: clientId,
    jwks: googleJwks,
  });
}

/* ── Apple ─────────────────────────────────────────────────────────── */

const appleJwks = createRemoteJWKSet(new URL('https://appleid.apple.com/auth/keys'));

export function appleVerifier(clientId: string): IdTokenVerifier {
  return createVerifier({
    issuer: 'https://appleid.apple.com',
    audience: clientId,
    jwks: appleJwks,
  });
}
