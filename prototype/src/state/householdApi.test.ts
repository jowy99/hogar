import { describe, it, expect, vi } from 'vitest'
import { createHouseholdApi } from './householdApi'

const BASE_URL = 'https://api.test'

function makeFetch(responses: Response[]) {
  const calls: Request[] = []
  const fetchFn = vi.fn(async (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
    calls.push(input instanceof Request ? input : new Request(input, init))
    return responses.shift() ?? new Response('no response', { status: 500 })
  })
  return { fetchFn, calls }
}

describe('createHouseholdApi', () => {
  it('create envía POST y devuelve data.household', async () => {
    const { fetchFn, calls } = makeFetch([
      new Response(JSON.stringify({ household: { id: 'h1', name: 'Mi Hogar' }, role: 'admin' }), { status: 201 }),
    ])
    const api = createHouseholdApi({ baseUrl: BASE_URL, fetchFn })
    const result = await api.create('Mi Hogar')
    expect(result.ok).toBe(true)
    if (result.ok) expect(result.data.household.name).toBe('Mi Hogar')
    expect(calls.length).toBe(1)
    const req = calls[0]
    expect(req.method).toBe('POST')
    expect(req.url).toBe(`${BASE_URL}/households`)
    expect(req.headers.get('content-type')).toBe('application/json')
    expect(req.credentials).toBe('include')
  })

  it('members devuelve el array de miembros', async () => {
    const members = [
      { accountId: 'a1', name: 'Ana', role: 'admin' as const },
      { accountId: 'a2', name: 'Leo', role: 'adult' as const },
    ]
    const { fetchFn } = makeFetch([
      new Response(JSON.stringify({ members })),
    ])
    const api = createHouseholdApi({ baseUrl: BASE_URL, fetchFn })
    const result = await api.members('h1')
    expect(result.ok).toBe(true)
    if (result.ok) expect(result.data).toEqual(members)
  })

  it('invite devuelve la url', async () => {
    const { fetchFn } = makeFetch([
      new Response(JSON.stringify({ id: 'i1', role: 'adult', expiresAt: '2026-12-01', url: 'https://app.test/#invitacion=abc' }), { status: 201 }),
    ])
    const api = createHouseholdApi({ baseUrl: BASE_URL, fetchFn })
    const result = await api.invite('h1', 'adult')
    expect(result.ok).toBe(true)
    if (result.ok) expect(result.data.url).toBe('https://app.test/#invitacion=abc')
  })

  it('accept con 409 ALREADY_MEMBER devuelve código y texto', async () => {
    const { fetchFn } = makeFetch([
      new Response(JSON.stringify({ code: 'ALREADY_MEMBER' }), { status: 409 }),
    ])
    const api = createHouseholdApi({ baseUrl: BASE_URL, fetchFn })
    const result = await api.accept('token123')
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.code).toBe('ALREADY_MEMBER')
      expect(result.error).toBe('Ya formas parte de este hogar.')
    }
  })

  it('remove con 204 sin cuerpo devuelve { ok: true, data: null }', async () => {
    const { fetchFn } = makeFetch([
      new Response(null, { status: 204 }),
    ])
    const api = createHouseholdApi({ baseUrl: BASE_URL, fetchFn })
    const result = await api.remove('h1', 'a2')
    expect(result.ok).toBe(true)
    if (result.ok) expect(result.data).toBeNull()
  })

  it('setRole con 409 LAST_ADMIN devuelve su texto', async () => {
    const { fetchFn } = makeFetch([
      new Response(JSON.stringify({ code: 'LAST_ADMIN' }), { status: 409 }),
    ])
    const api = createHouseholdApi({ baseUrl: BASE_URL, fetchFn })
    const result = await api.setRole('h1', 'a1', 'adult')
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.code).toBe('LAST_ADMIN')
      expect(result.error).toBe('El hogar necesita al menos una persona administradora. Nombra a otra antes.')
    }
  })

  it('401 UNAUTHENTICATED emite sesion-caducada', async () => {
    const eventFired = vi.fn()
    globalThis.addEventListener?.('sesion-caducada', eventFired)
    const { fetchFn } = makeFetch([
      new Response(JSON.stringify({ code: 'UNAUTHENTICATED' }), { status: 401 }),
    ])
    const api = createHouseholdApi({ baseUrl: BASE_URL, fetchFn })
    const result = await api.create('Hogar')
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.code).toBe('UNAUTHENTICATED')
    expect(eventFired).toHaveBeenCalledOnce()
    globalThis.removeEventListener?.('sesion-caducada', eventFired)
  })

  it('fetch que lanza devuelve OFFLINE', async () => {
    const { fetchFn } = makeFetch([])
    fetchFn.mockImplementationOnce(() => Promise.reject(new Error('no red')))
    const api = createHouseholdApi({ baseUrl: BASE_URL, fetchFn })
    const result = await api.members('h1')
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.code).toBe('OFFLINE')
      expect(result.error).toBe('No hay conexión. Vuelve a probar cuando tengas red.')
    }
  })

  it('500 con cuerpo no JSON devuelve UNKNOWN', async () => {
    const { fetchFn } = makeFetch([
      new Response('Internal Server Error', { status: 500 }),
    ])
    const api = createHouseholdApi({ baseUrl: BASE_URL, fetchFn })
    const result = await api.create('Hogar')
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.code).toBe('UNKNOWN')
      expect(result.error).toBe('Algo ha fallado. Vuelve a probar.')
    }
  })

  it('un id con / se codifica en la ruta', async () => {
    const { fetchFn, calls } = makeFetch([
      new Response(JSON.stringify({ members: [] })),
    ])
    const api = createHouseholdApi({ baseUrl: BASE_URL, fetchFn })
    await api.members('a/b')
    expect(calls[0].url).toBe(`${BASE_URL}/households/a%2Fb/members`)
  })
})

describe('invitations', () => {
  it('devuelve la lista que viene dentro de { invitations }', async () => {
    const list = [{ id: 'i1', role: 'adult', expiresAt: '2026-11-25T10:00:00.000Z', createdBy: 'a1' }]
    const fetchFn = vi.fn<typeof fetch>(async () => new Response(JSON.stringify({ invitations: list }), { status: 200 }))
    const api = createHouseholdApi({ baseUrl: 'https://api.test', fetchFn })
    expect(await api.invitations('h1')).toEqual({ ok: true, data: list })
  })
})
