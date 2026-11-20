import { describe, it, expect } from 'vitest'
import { createMockAuth, readSession, saveSession, clearSession, SESSION_KEY } from './auth'

function mockLocalStorage() {
  const store = new Map<string, string>()
  globalThis.localStorage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => store.set(key, value),
    removeItem: (key: string) => store.delete(key),
  } as unknown as Storage
}

describe('auth — simulador', () => {
  it('entra con prueba@ejemplo.es / contraseña correcta', async () => {
    const auth = createMockAuth()
    const res = await auth.loginWithPassword('prueba@ejemplo.es', 'probando la casa 2026')
    expect(res.ok).toBe(true)
    if (res.ok) {
      expect(res.session.accountId).toBe('a1a1a1a1-0000-0000-0000-000000000001')
      expect(res.session.name).toBe('Ana')
      expect(res.session.email).toBe('prueba@ejemplo.es')
      expect(res.session.method).toBe('password')
    }
  })

  it('mismo mensaje genérico para contraseña mala o correo desconocido', async () => {
    const auth = createMockAuth()
    const r1 = await auth.loginWithPassword('prueba@ejemplo.es', 'mal')
    const r2 = await auth.loginWithPassword('otro@ejemplo.es', 'probando la casa 2026')
    expect(r1.ok).toBe(false)
    if (!r1.ok) expect(r1.error).toBe('Correo o contraseña incorrectos.')
    expect(r2.ok).toBe(false)
    if (!r2.ok) expect(r2.error).toBe('Correo o contraseña incorrectos.')
  })

  describe('register', () => {
    it('contraseña corta devuelve error de longitud', async () => {
      const auth = createMockAuth()
      const res = await auth.register({ name: 'Test', email: 'test@ejemplo.es', password: 'corta' })
      expect(res.ok).toBe(false)
      if (!res.ok) expect(res.error).toBe('Usa al menos 10 caracteres.')
    })

    it('registro correcto devuelve ok', async () => {
      const auth = createMockAuth()
      const res = await auth.register({ name: 'Test', email: 'test@ejemplo.es', password: 'una clave segura' })
      expect(res.ok).toBe(true)
    })

    it('un correo con cuenta recibe la misma respuesta y no cambia la contraseña', async () => {
      const auth = createMockAuth()
      const r = await auth.register({ name: 'Ana', email: 'prueba@ejemplo.es', password: 'otra clave segura' })
      expect(r).toEqual({ ok: true })
      expect((await auth.loginWithPassword('prueba@ejemplo.es', 'otra clave segura')).ok).toBe(false)
    })

    it('sin confirmar el código no hay cuenta; al confirmarlo se entra y la contraseña vale', async () => {
      const auth = createMockAuth()
      const r = await auth.register({ name: 'Test', email: 'test@ejemplo.es', password: 'una clave segura' })
      expect(r.ok).toBe(true)
      expect((await auth.loginWithPassword('test@ejemplo.es', 'una clave segura')).ok).toBe(false)
      const code = r.ok ? r.demoCode ?? '' : ''
      expect(code).toMatch(/^\d{6}$/)
      const v = await auth.verifyCode('test@ejemplo.es', code, 'verify')
      expect(v.ok).toBe(true)
      expect((await auth.loginWithPassword('test@ejemplo.es', 'una clave segura')).ok).toBe(true)
    })
  })

  describe('código', () => {
    let t = 0
    function now() { return t }
    let r = 0
    function random() {
      r = (r + 1) % 1000000
      return r / 1000000
    }

    it('requestCode + verifyCode con demoCode → ok', async () => {
      t = 0; r = 0
      const auth = createMockAuth({ now, random })
      const req = await auth.requestCode('prueba@ejemplo.es')
      expect(req.ok).toBe(true)
      if (req.ok && req.demoCode) {
        const res = await auth.verifyCode('prueba@ejemplo.es', req.demoCode)
        expect(res.ok).toBe(true)
      }
    })

    it('reutilizar código → error', async () => {
      t = 0; r = 0
      const auth = createMockAuth({ now, random })
      const req = await auth.requestCode('prueba@ejemplo.es')
      if (req.ok && req.demoCode) {
        await auth.verifyCode('prueba@ejemplo.es', req.demoCode)
        const res = await auth.verifyCode('prueba@ejemplo.es', req.demoCode)
        expect(res.ok).toBe(false)
      }
    })

    it('código caducado (11 min) → error', async () => {
      t = 0; r = 0
      const auth = createMockAuth({ now, random })
      const req = await auth.requestCode('prueba@ejemplo.es')
      t = 11 * 60 * 1000
      if (req.ok && req.demoCode) {
        const res = await auth.verifyCode('prueba@ejemplo.es', req.demoCode)
        expect(res.ok).toBe(false)
      }
    })

    it('5 fallos y luego el bueno → error', async () => {
      t = 0; r = 0
      const auth = createMockAuth({ now, random })
      const req = await auth.requestCode('prueba@ejemplo.es')
      if (req.ok && req.demoCode) {
        for (let i = 0; i < 5; i++) {
          await auth.verifyCode('prueba@ejemplo.es', '000000')
        }
        const res = await auth.verifyCode('prueba@ejemplo.es', req.demoCode)
        expect(res.ok).toBe(false)
      }
    })

    it('requestCode de correo desconocido → ok sin demoCode', async () => {
      t = 0; r = 0
      const auth = createMockAuth({ now, random })
      const res = await auth.requestCode('desconocido@ejemplo.es')
      expect(res.ok).toBe(true)
      if (res.ok) expect(res.demoCode).toBeUndefined()
    })
  })

  describe('localStorage', () => {
    it('vacío → null', () => {
      mockLocalStorage()
      expect(readSession()).toBeNull()
    })

    it('JSON roto → null', () => {
      mockLocalStorage()
      globalThis.localStorage.setItem(SESSION_KEY, '{no valido')
      expect(readSession()).toBeNull()
    })

    it('tras saveSession devuelve la misma sesión', () => {
      mockLocalStorage()
      const s = { accountId: 'x', name: 'A', email: 'a@b.c', method: 'password' as const, since: '2026-01-01T00:00:00.000Z' }
      saveSession(s)
      expect(readSession()).toEqual(s)
    })

    it('clearSession → null', () => {
      mockLocalStorage()
      saveSession({ accountId: 'x', name: 'A', email: 'a@b.c', method: 'password' as const, since: '2026-01-01T00:00:00.000Z' })
      clearSession()
      expect(readSession()).toBeNull()
    })
  })
})
