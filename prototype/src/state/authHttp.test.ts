import { describe, it, expect, vi } from 'vitest'
import { createHttpAuth } from './authHttp'

function makeFetch(responses: unknown[]) {
  const calls: unknown[][] = []
  let idx = 0
  const fn = vi.fn(async (url: string, init?: RequestInit) => {
    calls.push([url, init])
    const body = responses[idx ?? 0]
    idx = (idx ?? 0) + 1
    const status = (body as { status?: number }).status ?? 200
    const json = (body as { json?: unknown }).json ?? body
    return typeof json === 'string' ? new Response(json, { status }) : new Response(JSON.stringify(json), { status })
  })
  return { fn, calls }
}

describe('authHttp', () => {
  const now = () => new Date('2026-11-18T12:00:00.000Z')

  it('1. loginWithPassword envía POST y devuelve sesión con since de now', async () => {
    const { fn, calls } = makeFetch([
      { status: 200, json: { account: { id: 'a1', name: 'Ana', email: 'ana@ejemplo.es' } } },
    ])
    const auth = createHttpAuth({ baseUrl: 'https://api.test', fetchFn: fn as unknown as typeof fetch as unknown as typeof fetch, now })
    const res = await auth.loginWithPassword('ana@ejemplo.es', 'contraseña123')
    expect(res.ok).toBe(true)
    if (res.ok) {
      expect(res.session.accountId).toBe('a1')
      expect(res.session.name).toBe('Ana')
      expect(res.session.email).toBe('ana@ejemplo.es')
      expect(res.session.method).toBe('password')
      expect(res.session.since).toBe('2026-11-18T12:00:00.000Z')
    }
    const [url, init] = calls[0] as [string, RequestInit?]
    expect(url).toBe('https://api.test/auth/login')
    expect(init?.method).toBe('POST')
    expect(init?.credentials).toBe('include')
    expect(init?.headers).toMatchObject({ 'content-type': 'application/json' })
  })

  it('2. 401 INVALID_CREDENTIALS → texto de credenciales', async () => {
    const { fn } = makeFetch([
      { status: 401, json: { code: 'INVALID_CREDENTIALS' } },
    ])
    const auth = createHttpAuth({ baseUrl: 'https://api.test', fetchFn: fn as unknown as typeof fetch as unknown as typeof fetch })
    const res = await auth.loginWithPassword('ana@ejemplo.es', 'mal')
    expect(res.ok).toBe(false)
    if (!res.ok) expect(res.error).toBe('Correo o contraseña incorrectos.')
  })

  it('3. requestCode con 202 → { ok: true } y sin demoCode', async () => {
    const { fn } = makeFetch([
      { status: 202, json: {} },
    ])
    const auth = createHttpAuth({ baseUrl: 'https://api.test', fetchFn: fn as unknown as typeof fetch })
    const res = await auth.requestCode('ana@ejemplo.es')
    expect(res.ok).toBe(true)
    if (res.ok) expect(res.demoCode).toBeUndefined()
  })

  it('4. verifyCode con 200 → sesión con method: code', async () => {
    const { fn } = makeFetch([
      { status: 200, json: { account: { id: 'a2', name: 'Leo', email: 'leo@ejemplo.es' } } },
    ])
    const auth = createHttpAuth({ baseUrl: 'https://api.test', fetchFn: fn as unknown as typeof fetch, now })
    const res = await auth.verifyCode('leo@ejemplo.es', '123456')
    expect(res.ok).toBe(true)
    if (res.ok) expect(res.session.method).toBe('code')
  })

  it('5a. register con 202 → pendiente de confirmar, sin sesión; verifyCode con verify crea la sesión', async () => {
    const { fn, calls } = makeFetch([
      { status: 202, json: { verification: 'sent' } },
      { status: 200, json: { account: { id: 'a3', name: 'Nora', email: 'nora@ejemplo.es' } } },
    ])
    const auth = createHttpAuth({ baseUrl: 'https://api.test', fetchFn: fn as unknown as typeof fetch, now })
    expect(await auth.register({ name: 'Nora', email: 'nora@ejemplo.es', password: 'passwordsegura' })).toEqual({ ok: true })
    const res = await auth.verifyCode('nora@ejemplo.es', '123456', 'verify')
    expect(JSON.parse(String((calls[1][1] as RequestInit).body))).toEqual({ email: 'nora@ejemplo.es', code: '123456', purpose: 'verify' })
    expect(res.ok).toBe(true)
    if (res.ok) expect(res.session.method).toBe('password')
  })

  it('5b. register con 409 REGISTRATION_FAILED → su texto', async () => {
    const { fn } = makeFetch([
      { status: 409, json: { code: 'REGISTRATION_FAILED' } },
    ])
    const auth = createHttpAuth({ baseUrl: 'https://api.test', fetchFn: fn as unknown as typeof fetch })
    const res = await auth.register({ name: 'X', email: 'x@x.com', password: 'passwordsegura' })
    expect(res.ok).toBe(false)
    if (!res.ok)
      expect(res.error).toBe(
        'No se ha podido crear la cuenta. Si ya tienes una, entra o recupera la contraseña.',
      )
  })

  it('5c. register con 400 VALIDATION_FAILED field=password → su texto', async () => {
    const { fn } = makeFetch([
      { status: 400, json: { code: 'VALIDATION_FAILED', field: 'password' } },
    ])
    const auth = createHttpAuth({ baseUrl: 'https://api.test', fetchFn: fn as unknown as typeof fetch })
    const res = await auth.register({ name: 'X', email: 'x@x.com', password: 'corta' })
    expect(res.ok).toBe(false)
    if (!res.ok) expect(res.error).toBe('La contraseña no cumple los requisitos.')
  })

  it('6. 429 RATE_LIMITED → su texto', async () => {
    const { fn } = makeFetch([
      { status: 429, json: { code: 'RATE_LIMITED' } },
    ])
    const auth = createHttpAuth({ baseUrl: 'https://api.test', fetchFn: fn as unknown as typeof fetch })
    const res = await auth.loginWithPassword('a@b.c', 'password123')
    expect(res.ok).toBe(false)
    if (!res.ok) expect(res.error).toBe('Demasiados intentos. Espera unos minutos y vuelve a probar.')
  })

  it('7. fetch que lanza → texto de conexión', async () => {
    const { fn } = makeFetch([
      { status: 200, json: {} },
    ])
    fn.mockRejectedValueOnce(new Error('Network error'))
    const auth = createHttpAuth({ baseUrl: 'https://api.test', fetchFn: fn as unknown as typeof fetch })
    const res = await auth.loginWithPassword('a@b.c', 'password123')
    expect(res.ok).toBe(false)
    if (!res.ok) expect(res.error).toBe('No hay conexión. Vuelve a probar cuando tengas red.')
  })

  it('8. requestPasswordReset con fetch que lanza → { ok: true }', async () => {
    const { fn } = makeFetch([])
    fn.mockRejectedValueOnce(new Error('Network error'))
    const auth = createHttpAuth({ baseUrl: 'https://api.test', fetchFn: fn as unknown as typeof fetch })
    const res = await auth.requestPasswordReset('ana@ejemplo.es')
    expect(res.ok).toBe(true)
  })

  it('9. withProvider no llama a fetchFn y devuelve texto de más adelante', async () => {
    const { fn } = makeFetch([])
    const auth = createHttpAuth({ baseUrl: 'https://api.test', fetchFn: fn as unknown as typeof fetch })
    const res = await auth.withProvider('google')
    expect(res.ok).toBe(false)
    if (!res.ok)
      expect(res.error).toBe(
        'Entrar con Google o Apple estará disponible más adelante.',
      )
    expect(fn).not.toHaveBeenCalled()
  })

  it('10. respuesta 500 con cuerpo no JSON → texto genérico', async () => {
    const fn = vi.fn(async () => {
      return {
        ok: false,
        status: 500,
        json: async () => { throw new SyntaxError('invalid json'); },
      }
    })
    const auth = createHttpAuth({ baseUrl: 'https://api.test', fetchFn: fn as unknown as typeof fetch })
    const res = await auth.loginWithPassword('a@b.c', 'password123')
    expect(res.ok).toBe(false)
    if (!res.ok) expect(res.error).toBe('Algo ha fallado. Vuelve a probar.')
  })
})

describe('createHttpAuth con respuestas reales del servidor', () => {
  const empty = (status: number) => new Response(null, { status })
  it('requestCode con 202 sin cuerpo es un éxito', async () => {
    const fetchFn = vi.fn<typeof fetch>(async () => empty(202))
    const auth = createHttpAuth({ baseUrl: 'https://api.test', fetchFn })
    expect(await auth.requestCode('ana@ejemplo.es')).toEqual({ ok: true })
  })
  it('requestPasswordReset envía el correo', async () => {
    const fetchFn = vi.fn<typeof fetch>(async () => empty(202))
    const auth = createHttpAuth({ baseUrl: 'https://api.test', fetchFn })
    expect(await auth.requestPasswordReset('ana@ejemplo.es')).toEqual({ ok: true })
    expect(fetchFn.mock.calls[0][0]).toBe('https://api.test/auth/password/forgot')
    expect(JSON.parse(String(fetchFn.mock.calls[0][1]!.body))).toEqual({ email: 'ana@ejemplo.es' })
  })
  it('un 500 con JSON no se presenta como falta de conexión', async () => {
    const fetchFn = vi.fn<typeof fetch>(async () => new Response(JSON.stringify({ code: 'INTERNAL_ERROR' }), { status: 500 }))
    const auth = createHttpAuth({ baseUrl: 'https://api.test', fetchFn })
    expect(await auth.loginWithPassword('ana@ejemplo.es', 'una frase larga')).toEqual({ ok: false, error: 'Algo ha fallado. Vuelve a probar.' })
  })
})
