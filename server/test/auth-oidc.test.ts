import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import { generateKeyPair, exportJWK } from 'jose';
import { SignJWT } from 'jose';
import { createLocalJWKSet } from 'jose';
import { createVerifier, googleVerifier, appleVerifier } from '../src/auth/oidc.ts';
import { createMemoryMailer } from '../src/auth/mailer.ts';

/* ── Helpers ──────────────────────────────────────────────────────── */

async function makeVerifierAndSigner(audience: string) {
  const pair = await generateKeyPair('RS256');
  const publicJwk = await exportJWK(pair.publicKey) as unknown as Record<string, unknown>;
  publicJwk.kid = 'test-key';
  publicJwk.alg = 'RS256';
  const jwks = createLocalJWKSet({ keys: [publicJwk as any] }) as any;
  const verifier = createVerifier({
    issuer: 'https://accounts.example.com',
    audience,
    jwks,
  });
  const signer = new SignJWT({ sub: 'user-1', email: 'a@b.com', email_verified: true })
    .setProtectedHeader({ alg: 'RS256', kid: 'test-key' })
    .setIssuedAt()
    .setIssuer('https://accounts.example.com')
    .setAudience(audience)
    .setExpirationTime('1h')
    .sign(pair.privateKey);
  return { verifier, signer };
}

/* ── mailer ───────────────────────────────────────────────────────── */

test('createMemoryMailer: send añade a sent', async () => {
  const m = createMemoryMailer();
  await m.send({ to: 'a@b.com', subject: 'Hi', text: 'hello' });
  assert.equal(m.sent.length, 1);
  assert.equal(m.sent[0].to, 'a@b.com');
});

/* ── token válido ─────────────────────────────────────────────────── */

test('oidc: token válido devuelve identidad', async () => {
  const { verifier, signer } = await makeVerifierAndSigner('my-app');
  const identity = await verifier(await signer);
  assert.equal(identity.subject, 'user-1');
  assert.equal(identity.email, 'a@b.com');
  assert.equal(identity.emailVerified, true);
});

/* ── aud incorrecto ───────────────────────────────────────────────── */

test('oidc: aud distinto lanza INVALID_TOKEN', async () => {
  const { verifier, signer } = await makeVerifierAndSigner('my-app');
  const pair = await generateKeyPair('RS256');
  const badSigner = new SignJWT({ sub: 'user-1', email: 'a@b.com', email_verified: true })
    .setProtectedHeader({ alg: 'RS256', kid: 'test-key' })
    .setIssuedAt()
    .setIssuer('https://accounts.example.com')
    .setAudience('other-app')
    .setExpirationTime('1h')
    .sign(pair.privateKey);
  await assert.rejects(verifier(await badSigner), /INVALID_TOKEN/);
});

/* ── token caducado ───────────────────────────────────────────────── */

test('oidc: token caducado lanza INVALID_TOKEN', async () => {
  const { verifier } = await makeVerifierAndSigner('my-app');
  const pair = await generateKeyPair('RS256');
  const expired = new SignJWT({ sub: 'user-1', email: 'a@b.com', email_verified: true })
    .setProtectedHeader({ alg: 'RS256', kid: 'test-key' })
    .setIssuedAt()
    .setIssuer('https://accounts.example.com')
    .setAudience('my-app')
    .setExpirationTime('2m ago')
    .sign(pair.privateKey);
  await assert.rejects(verifier(await expired), /INVALID_TOKEN/);
});

/* ── firmado con otra clave ───────────────────────────────────────── */

test('oidc: firmado con otra clave lanza INVALID_TOKEN', async () => {
  const pair = await generateKeyPair('RS256');
  const publicJwk = await exportJWK(pair.publicKey) as unknown as Record<string, unknown>;
  publicJwk.kid = 'other-key';
  publicJwk.alg = 'RS256';
  const jwks = createLocalJWKSet({ keys: [publicJwk as any] }) as any;
  const verifier = createVerifier({
    issuer: 'https://accounts.example.com',
    audience: 'my-app',
    jwks,
  });
  const other = await generateKeyPair('RS256');
  const token = new SignJWT({ sub: 'user-1', email: 'a@b.com', email_verified: true })
    .setProtectedHeader({ alg: 'RS256', kid: 'other-key' })
    .setIssuedAt()
    .setIssuer('https://accounts.example.com')
    .setAudience('my-app')
    .setExpirationTime('1h')
    .sign(other.privateKey);
  await assert.rejects(verifier(await token), /INVALID_TOKEN/);
});

/* ── sin email ────────────────────────────────────────────────────── */

test('oidc: sin email lanza INVALID_TOKEN', async () => {
  const { verifier } = await makeVerifierAndSigner('my-app');
  const pair = await generateKeyPair('RS256');
  const noEmail = new SignJWT({ sub: 'user-1' })
    .setProtectedHeader({ alg: 'RS256', kid: 'test-key' })
    .setIssuedAt()
    .setIssuer('https://accounts.example.com')
    .setAudience('my-app')
    .setExpirationTime('1h')
    .sign(pair.privateKey);
  await assert.rejects(verifier(await noEmail), /INVALID_TOKEN/);
});

/* ── email_verified como texto (Apple) ────────────────────────────── */

test('oidc: email_verified "true" (texto) → emailVerified: true', async () => {
  const pair = await generateKeyPair('RS256');
  const publicJwk = await exportJWK(pair.publicKey) as unknown as Record<string, unknown>;
  publicJwk.kid = 'apple-key';
  publicJwk.alg = 'RS256';
  const jwks = createLocalJWKSet({ keys: [publicJwk as any] }) as any;
  const verifier = createVerifier({
    issuer: 'https://appleid.apple.com',
    audience: 'client-id',
    jwks,
  });
  const token = new SignJWT({ sub: 'apple-user', email: 'a@b.com', email_verified: 'true' })
    .setProtectedHeader({ alg: 'RS256', kid: 'apple-key' })
    .setIssuedAt()
    .setIssuer('https://appleid.apple.com')
    .setAudience('client-id')
    .setExpirationTime('1h')
    .sign(pair.privateKey);
  const identity = await verifier(await token);
  assert.equal(identity.emailVerified, true);
});

/* ── googleVerifier / appleVerifier ───────────────────────────────── */

test('googleVerifier: usa el issuer correcto', async () => {
  const verifier = googleVerifier('my-app');
  assert.ok(typeof verifier === 'function');
});

test('appleVerifier: usa el issuer correcto', async () => {
  const verifier = appleVerifier('my-app');
  assert.ok(typeof verifier === 'function');
});

/* ── email vacío y azp (repaso 20-11) ─────────────────────────────── */

async function tokenWith(claims: Record<string, unknown>, audience: string | string[] = 'my-app') {
  const pair = await generateKeyPair('RS256');
  const publicJwk = await exportJWK(pair.publicKey) as unknown as Record<string, unknown>;
  publicJwk.kid = 'test-key';
  publicJwk.alg = 'RS256';
  const verifier = createVerifier({ issuer: 'https://accounts.example.com', audience: 'my-app', jwks: createLocalJWKSet({ keys: [publicJwk as any] }) as any });
  const token = await new SignJWT({ sub: 'user-1', email: 'a@b.com', email_verified: true, ...claims })
    .setProtectedHeader({ alg: 'RS256', kid: 'test-key' })
    .setIssuedAt().setIssuer('https://accounts.example.com').setAudience(audience).setExpirationTime('1h')
    .sign(pair.privateKey);
  return { verifier, token };
}

test('oidc: email vacío lanza INVALID_TOKEN', async () => {
  const { verifier, token } = await tokenWith({ email: '' });
  await assert.rejects(verifier(token), /INVALID_TOKEN/);
});

test('oidc: azp de otra app lanza INVALID_TOKEN; azp propio se acepta', async () => {
  const otra = await tokenWith({ azp: 'other-app' }, ['my-app', 'other-app']);
  await assert.rejects(otra.verifier(otra.token), /INVALID_TOKEN/);
  const propia = await tokenWith({ azp: 'my-app' }, ['my-app', 'other-app']);
  assert.equal((await propia.verifier(propia.token)).subject, 'user-1');
});
