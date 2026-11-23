/**
 * Avisos push sin contenido (RFC 8030 + VAPID, RFC 8292): el servicio de push no recibe ningún dato del hogar;
 * el service worker muestra un texto genérico y la app pide los avisos con su sesión.
 */
import { SignJWT, exportJWK, generateKeyPair, importJWK, type JWK } from 'jose'

/** Solo servicios de push conocidos: el servidor hace una petición a esta URL (evita SSRF). */
const HOSTS = [/^fcm\.googleapis\.com$/, /^updates\.push\.services\.mozilla\.com$/, /\.push\.apple\.com$/, /\.notify\.windows\.com$/]

export function pushEndpointOk(v: unknown): v is string {
  if (typeof v !== 'string' || v.length > 1000) return false
  try {
    const u = new URL(v)
    return u.protocol === 'https:' && u.port === '' && u.username === '' && HOSTS.some((h) => h.test(u.hostname))
  } catch { return false }
}

export interface Pusher {
  publicKey: string
  /** Devuelve false si la suscripción ya no existe y hay que borrarla. */
  send(endpoint: string): Promise<boolean>
}

const b64 = (s: string) => Buffer.from(s, 'base64url')

export async function createPusher(opts: { privateJwk: JWK; subject: string; fetchFn?: typeof fetch }): Promise<Pusher> {
  const key = await importJWK({ ...opts.privateJwk, alg: 'ES256' }, 'ES256')
  const publicKey = Buffer.concat([Buffer.from([4]), b64(opts.privateJwk.x!), b64(opts.privateJwk.y!)]).toString('base64url')
  const fetchFn = opts.fetchFn ?? fetch
  return {
    publicKey,
    async send(endpoint) {
      if (!pushEndpointOk(endpoint)) return false
      const jwt = await new SignJWT({}).setProtectedHeader({ alg: 'ES256', typ: 'JWT' }).setAudience(new URL(endpoint).origin).setSubject(opts.subject).setExpirationTime('12h').sign(key)
      try {
        const res = await fetchFn(endpoint, { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(5000), headers: { authorization: `vapid t=${jwt}, k=${publicKey}`, ttl: '86400', urgency: 'normal', 'content-length': '0' } })
        return res.status !== 404 && res.status !== 410
      } catch { return true }
    },
  }
}

export async function generateVapid(): Promise<JWK> {
  const { privateKey } = await generateKeyPair('ES256', { extractable: true })
  return exportJWK(privateKey)
}
