export type HouseholdRole = 'admin' | 'adult' | 'minor'
export type Member = { accountId: string; name: string; role: HouseholdRole }
export type ApiResult<T> = { ok: true; data: T } | { ok: false; code: string; error: string }

export interface HouseholdApi {
  create(name: string): Promise<ApiResult<{ household: { id: string; name: string }; role: HouseholdRole }>>
  members(householdId: string): Promise<ApiResult<Member[]>>
  rename(householdId: string, name: string): Promise<ApiResult<{ household: { id: string; name: string } }>>
  invite(householdId: string, role: 'admin' | 'adult'): Promise<ApiResult<{ id: string; role: string; expiresAt: string; url: string }>>
  invitations(householdId: string): Promise<ApiResult<Array<{ id: string; role: string; expiresAt: string; createdBy: string }>>>
  revoke(householdId: string, invitationId: string): Promise<ApiResult<null>>
  preview(token: string): Promise<ApiResult<{ householdName: string; invitedBy: string; role: string }>>
  accept(token: string): Promise<ApiResult<{ household: { id: string; name: string }; role: HouseholdRole }>>
  setRole(householdId: string, accountId: string, role: HouseholdRole): Promise<ApiResult<{ accountId: string; name: string; role: HouseholdRole }>>
  remove(householdId: string, accountId: string): Promise<ApiResult<null>>
}

const OFFLINE = 'No hay conexión. Vuelve a probar cuando tengas red.'
const UNKNOWN = 'Algo ha fallado. Vuelve a probar.'

const ERROR_TEXTS: Record<string, string> = {
  HOUSEHOLD_LIMIT: 'Has llegado al número máximo de hogares que puedes crear.',
  LAST_ADMIN: 'El hogar necesita al menos una persona administradora. Nombra a otra antes.',
  INVALID_INVITATION: 'La invitación no es válida: puede que haya caducado o que ya se haya usado.',
  ALREADY_MEMBER: 'Ya formas parte de este hogar.',
  EMAIL_NOT_VERIFIED: 'Confirma tu correo antes de invitar o unirte a un hogar.',
  FORBIDDEN: 'No tienes permiso para hacer esto.',
  NOT_FOUND: 'No se encuentra el hogar.',
  VALIDATION_FAILED: 'Revisa los datos.',
  RATE_LIMITED: 'Demasiados intentos. Espera unos minutos y vuelve a probar.',
  UNAUTHENTICATED: 'Tu sesión ha caducado. Vuelve a entrar.',
}

function errorText(body: unknown): { code: string; error: string } {
  if (typeof body !== 'object' || body === null) return { code: 'UNKNOWN', error: UNKNOWN }
  const { code } = body as { code?: unknown }
  if (typeof code === 'string' && ERROR_TEXTS[code]) return { code, error: ERROR_TEXTS[code] }
  return { code: 'UNKNOWN', error: UNKNOWN }
}

export function createHouseholdApi(opts: { baseUrl: string; fetchFn?: typeof fetch }): HouseholdApi {
  const fetchImpl = opts.fetchFn ?? fetch
  const baseUrl = opts.baseUrl.replace(/\/+$/, '')

  async function request<T>(path: string, method: string, body?: unknown): Promise<ApiResult<T>> {
    let res: Response
    try {
      res = await fetchImpl(`${baseUrl}${path}`, {
        method,
        credentials: 'include',
        headers: body !== undefined ? { 'content-type': 'application/json' } : undefined,
        body: body !== undefined ? JSON.stringify(body) : undefined,
      })
    } catch {
      return { ok: false, code: 'OFFLINE', error: OFFLINE }
    }

    let data: unknown = null
    try {
      const text = await res.text()
      data = text ? JSON.parse(text) : null
    } catch {
      data = null
    }

    if (res.status === 204) return { ok: true, data: null as T }

    if (!res.ok) {
      const { code, error } = errorText(data)
      if (code === 'UNAUTHENTICATED') {
        globalThis.dispatchEvent?.(new Event('sesion-caducada'))
      }
      return { ok: false, code, error }
    }

    return { ok: true, data: data as T }
  }

  return {
    async create(name) {
      return request('/households', 'POST', { name })
    },
    async members(householdId) {
      const result = await request<{ members: Member[] }>(`/households/${encodeURIComponent(householdId)}/members`, 'GET')
      if (!result.ok) return result
      return { ok: true, data: (result.data as { members: Member[] }).members }
    },
    async rename(householdId, name) {
      return request(`/households/${encodeURIComponent(householdId)}`, 'PATCH', { name })
    },
    async invite(householdId, role) {
      return request(`/households/${encodeURIComponent(householdId)}/invitations`, 'POST', { role })
    },
    async invitations(householdId) {
      type Inv = { id: string; role: string; expiresAt: string; createdBy: string }
      const result = await request<{ invitations: Inv[] }>(`/households/${encodeURIComponent(householdId)}/invitations`, 'GET')
      if (!result.ok) return result
      return { ok: true, data: (result.data as { invitations: Inv[] }).invitations }
    },
    async revoke(householdId, invitationId) {
      return request(`/households/${encodeURIComponent(householdId)}/invitations/${encodeURIComponent(invitationId)}`, 'DELETE')
    },
    async preview(token) {
      return request('/invitations/preview', 'POST', { token })
    },
    async accept(token) {
      return request('/invitations/accept', 'POST', { token })
    },
    async setRole(householdId, accountId, role) {
      return request(`/households/${encodeURIComponent(householdId)}/members/${encodeURIComponent(accountId)}`, 'PATCH', { role })
    },
    async remove(householdId, accountId) {
      return request(`/households/${encodeURIComponent(householdId)}/members/${encodeURIComponent(accountId)}`, 'DELETE')
    },
  }
}
