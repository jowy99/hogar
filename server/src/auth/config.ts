/** Configuración del acceso (CON-06) a partir de las variables de entorno. Sin secretos en el código. */
import type { AuthDeps } from './routes.ts'
import { createMemoryMailer, createResendMailer } from './mailer.ts'
import { randomBytes } from 'node:crypto'
import { appleVerifier, googleVerifier } from './oidc.ts'

export function authFromEnv(env: NodeJS.ProcessEnv): Omit<AuthDeps, 'db'> {
  const production = env.NODE_ENV === 'production'
  const codeSecret = env.AUTH_CODE_SECRET ?? ''
  if (production && codeSecret.length < 32) throw new Error('Falta AUTH_CODE_SECRET (32 caracteres o más).')
  if (production && !(env.RESEND_API_KEY && env.MAIL_FROM)) throw new Error('Faltan RESEND_API_KEY y MAIL_FROM: sin ellos no llegarían los códigos.')
  if (production && !env.APP_URL) throw new Error('Falta APP_URL.')

  const mailer = env.RESEND_API_KEY && env.MAIL_FROM
    ? createResendMailer({ apiKey: env.RESEND_API_KEY, from: env.MAIL_FROM })
    : createMemoryMailer()

  return {
    mailer,
    // Sin secreto configurado (solo fuera de producción), uno aleatorio por arranque: los códigos no sobreviven a un reinicio.
    codeSecret: codeSecret || randomBytes(32).toString('hex'),
    appUrl: env.APP_URL ?? 'http://localhost:5173',
    secureCookie: production || env.COOKIE_SECURE === '1',
    google: env.GOOGLE_CLIENT_ID ? googleVerifier(env.GOOGLE_CLIENT_ID) : undefined,
    apple: env.APPLE_CLIENT_ID ? appleVerifier(env.APPLE_CLIENT_ID) : undefined,
    // En producción el límite por IP no se toca; en local las e2e salen todas de 127.0.0.1.
    perIpMax: !production && Number(env.AUTH_IP_LIMIT) > 0 ? Number(env.AUTH_IP_LIMIT) : undefined,
  }
}
