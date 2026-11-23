/** Qué pantalla toca al abrir la app con cuenta real: completar cuenta, unirse o crear hogar, elegir hogar o entrar. */
export type EntryHousehold = { id: string; name: string; role: 'admin' | 'adult' | 'minor' }
export interface EntryInput {
  /** Respuesta de /me; null si no hay red. */
  me: { username: string | null; ageBand: string | null; askHousehold: boolean; households: EntryHousehold[] } | null
  /** Hogar guardado en este dispositivo. */
  active: EntryHousehold | null
  /** Ya se eligió hogar desde que se abrió la app (recargar no vuelve a preguntar). */
  chosen: boolean
  /** La app se abrió con un enlace de invitación. */
  invited: boolean
}
export type Entry =
  | { step: 'account' }
  | { step: 'setup' }
  | { step: 'choose'; households: EntryHousehold[] }
  | { step: 'enter'; household: EntryHousehold }
  | { step: 'offline' }

export function decideEntry({ me, active, chosen, invited }: EntryInput): Entry {
  if (!me) return active ? { step: 'enter', household: active } : { step: 'offline' }
  if (!me.username || !me.ageBand) return { step: 'account' }
  if (invited || me.households.length === 0) return { step: 'setup' }
  if (me.households.length === 1) return { step: 'enter', household: me.households[0] }
  // El nombre y el rol salen del servidor, por si han cambiado; un hogar del que ya no se es miembro no vale.
  const current = me.households.find((h) => h.id === active?.id)
  if (current && (chosen || !me.askHousehold)) return { step: 'enter', household: current }
  return { step: 'choose', households: me.households }
}

/** Nombre de usuario sugerido a partir del nombre: «María José Pérez» → «maria_jose». */
export function suggestUsername(name: string): string {
  const base = name.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^[^a-z]+/, '').replace(/_+$/, '')
  const parts = base.split('_').slice(0, 2).join('_').slice(0, 20).replace(/_+$/, '')
  return parts.length >= 3 ? parts : parts ? `${parts}_casa` : ''
}
export const usernameShape = (u: string): boolean => /^[a-z][a-z0-9_]{2,19}$/.test(u)
