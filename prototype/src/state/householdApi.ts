export type HouseholdRole = 'admin' | 'adult' | 'minor'
export type Kinship = 'partner' | 'parent' | 'child' | 'grandparent' | 'relative' | 'flatmate' | 'other'
export type Member = { accountId: string; name: string; username?: string | null; kinship?: Kinship | null; role: HouseholdRole }
export type Me = {
  account: { id: string; displayName: string; username: string | null; ageBand: 'adult' | 'teen' | null; isMinor: boolean; preferences: { theme?: string; mode?: string; askHousehold?: boolean } }
  memberships: { householdId: string; householdName: string; role: HouseholdRole }[]
}
export type JoinRequest = { id: string; accountId: string; name: string; username: string | null; isMinor: boolean; kinship: Kinship; proposedRole: 'adult' | 'minor'; createdAt: string }
export type MyRequest = { id: string; status: 'pending' | 'accepted' | 'rejected' | 'expired'; createdAt: string; household: { id: string; name: string } | null }
export type Notice = { id: string; kind: 'join_request' | 'joined' | 'request_accepted' | 'request_rejected'; data: { name?: string; username?: string | null; requestId?: string }; householdId: string | null; createdAt: string; read: boolean }

export const KINSHIP_LABEL: Record<Kinship, string> = { partner: 'Pareja', parent: 'Madre o padre', child: 'Hija o hijo', grandparent: 'Abuela o abuelo', relative: 'Otro familiar', flatmate: 'Compañera o compañero de piso', other: 'Otra relación' }
export type ApiResult<T> = { ok: true; data: T } | { ok: false; code: string; error: string }

export interface HouseholdApi {
  create(name: string): Promise<ApiResult<{ household: { id: string; name: string }; role: HouseholdRole }>>
  members(householdId: string): Promise<ApiResult<Member[]>>
  rename(householdId: string, name: string): Promise<ApiResult<{ household: { id: string; name: string } }>>
  me(): Promise<ApiResult<Me>>
  complete(username: string, ageBand: 'adult' | 'teen'): Promise<ApiResult<{ username: string }>>
  usernameAvailable(username: string): Promise<ApiResult<{ valid: boolean; available: boolean }>>
  changeUsername(username: string): Promise<ApiResult<{ username: string }>>
  preferences(p: { theme?: string; mode?: string; askHousehold?: boolean }): Promise<ApiResult<unknown>>
  createCode(householdId: string): Promise<ApiResult<{ code: { id: string; value: string; expiresAt: string } }>>
  requestJoin(code: string, kinship: Kinship, role: 'adult' | 'minor'): Promise<ApiResult<{ request: { id: string } }>>
  myRequests(): Promise<ApiResult<MyRequest[]>>
  cancelRequest(id: string): Promise<ApiResult<null>>
  joinRequests(householdId: string): Promise<ApiResult<JoinRequest[]>>
  decide(householdId: string, requestId: string, accept: boolean, role?: 'adult' | 'minor'): Promise<ApiResult<null>>
  notices(): Promise<ApiResult<Notice[]>>
  readNotices(): Promise<ApiResult<null>>
  pushKey(): Promise<ApiResult<{ publicKey: string }>>
  savePush(endpoint: string): Promise<ApiResult<null>>
  removePush(endpoint: string): Promise<ApiResult<null>>
  invite(householdId: string, role: HouseholdRole): Promise<ApiResult<{ id: string; role: string; expiresAt: string; url: string }>>
  invitations(householdId: string): Promise<ApiResult<Array<{ id: string; kind?: 'link' | 'code'; role: string; expiresAt: string; createdBy: string }>>>
  revoke(householdId: string, invitationId: string): Promise<ApiResult<null>>
  preview(token: string): Promise<ApiResult<{ householdName: string; invitedBy: string; role: string }>>
  accept(token: string, kinship?: Kinship): Promise<ApiResult<{ household: { id: string; name: string }; role: HouseholdRole }>>
  setRole(householdId: string, accountId: string, role: HouseholdRole): Promise<ApiResult<{ accountId: string; name: string; role: HouseholdRole }>>
  remove(householdId: string, accountId: string): Promise<ApiResult<null>>
  calendarFeed(householdId: string): Promise<ApiResult<{ active: boolean; createdAt: string | null }>>
  createCalendarFeed(householdId: string): Promise<ApiResult<{ path: string }>>
  deleteCalendarFeed(householdId: string): Promise<ApiResult<null>>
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
  INVALID_CODE: 'El código no es válido: puede que esté mal escrito, haya caducado o ya se haya usado.',
  ALREADY_REQUESTED: 'Ya has pedido entrar en este hogar. Falta que lo acepten.',
  USERNAME_TAKEN: 'Ese nombre de usuario ya está cogido. Prueba con otro.',
  USERNAME_COOLDOWN: 'Solo se puede cambiar una vez cada 30 días.',
  ALREADY_COMPLETE: 'Tu cuenta ya está completa. Recarga la página.',
  PROFILE_INCOMPLETE: 'Elige antes tu nombre de usuario.',
  MINOR_NOT_ALLOWED: 'Para crear un hogar hay que ser mayor de edad. Puedes unirte a uno.',
  MINOR_ROLE: 'Esta persona es menor de edad: solo puede entrar como menor.',
  UNAUTHENTICATED: 'Tu sesión ha caducado. Vuelve a entrar.',
}

function errorText(body: unknown): { code: string; error: string } {
  if (typeof body !== 'object' || body === null) return { code: 'UNKNOWN', error: UNKNOWN }
  const { code } = body as { code?: unknown }
  if (typeof code === 'string' && ERROR_TEXTS[code]) return { code, error: ERROR_TEXTS[code] }
  return { code: 'UNKNOWN', error: UNKNOWN }
}

/** Saca una lista de la respuesta sin perder el tipo del error. */
function pick<K extends string, V>(r: ApiResult<Record<K, V>>, key: K): ApiResult<V> {
  return r.ok ? { ok: true, data: r.data[key] } : r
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
    async me() { return request('/me', 'GET') },
    async complete(username, ageBand) { return request('/me/complete', 'POST', { username, ageBand }) },
    async usernameAvailable(username) { return request(`/me/username-available?u=${encodeURIComponent(username)}`, 'GET') },
    async changeUsername(username) { return request('/me/username', 'PATCH', { username }) },
    async preferences(p) { return request('/me/preferences', 'PATCH', p) },
    async createCode(householdId) { return request(`/households/${encodeURIComponent(householdId)}/codes`, 'POST', {}) },
    async requestJoin(code, kinship, role) { return request('/join-requests', 'POST', { code, kinship, role }) },
    async myRequests() { return pick(await request<{ requests: MyRequest[] }>('/me/join-requests', 'GET'), 'requests') },
    async cancelRequest(id) { return request(`/me/join-requests/${encodeURIComponent(id)}`, 'DELETE') },
    async joinRequests(householdId) { return pick(await request<{ requests: JoinRequest[] }>(`/households/${encodeURIComponent(householdId)}/join-requests`, 'GET'), 'requests') },
    async decide(householdId, requestId, accept, role) {
      return request(`/households/${encodeURIComponent(householdId)}/join-requests/${encodeURIComponent(requestId)}/${accept ? 'accept' : 'reject'}`, 'POST', accept ? { role } : {})
    },
    async notices() { return pick(await request<{ notifications: Notice[] }>('/me/notifications', 'GET'), 'notifications') },
    async readNotices() { return request('/me/notifications/read', 'POST', {}) },
    async pushKey() { return request('/push/key', 'GET') },
    async savePush(endpoint) { return request('/me/push', 'POST', { endpoint }) },
    async removePush(endpoint) { return request('/me/push', 'DELETE', { endpoint }) },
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
      type Inv = { id: string; kind?: 'link' | 'code'; role: string; expiresAt: string; createdBy: string }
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
    async accept(token, kinship) {
      return request('/invitations/accept', 'POST', kinship ? { token, kinship } : { token })
    },
    async setRole(householdId, accountId, role) {
      return request(`/households/${encodeURIComponent(householdId)}/members/${encodeURIComponent(accountId)}`, 'PATCH', { role })
    },
    async remove(householdId, accountId) {
      return request(`/households/${encodeURIComponent(householdId)}/members/${encodeURIComponent(accountId)}`, 'DELETE')
    },
    async calendarFeed(householdId) {
      return request(`/households/${encodeURIComponent(householdId)}/calendar-feed`, 'GET')
    },
    async createCalendarFeed(householdId) {
      return request(`/households/${encodeURIComponent(householdId)}/calendar-feed`, 'POST', {})
    },
    async deleteCalendarFeed(householdId) {
      return request(`/households/${encodeURIComponent(householdId)}/calendar-feed`, 'DELETE')
    },
  }
}
