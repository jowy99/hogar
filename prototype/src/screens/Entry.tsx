import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { decideEntry, type EntryHousehold } from '../core/entry'
import { createHouseholdApi, type Me } from '../state/householdApi'
import { clearActiveHousehold, readActiveHousehold, saveActiveHousehold } from '../state/household'
import { adoptPreferences, onLookChange } from '../state/look'
import { AuthLayout } from './AuthScreen'
import { AccountSetup } from './AccountSetup'
import { HouseholdSetup } from './HouseholdSetup'
import { HouseholdChooser } from './HouseholdChooser'

/** Vale hasta cerrar la app: recargar no vuelve a preguntar el hogar. */
const CHOSEN = 'hogar-elegido'
const chosen = () => { try { return sessionStorage.getItem(CHOSEN) === '1' } catch { return false } }
const markChosen = () => { try { sessionStorage.setItem(CHOSEN, '1') } catch { /* sin almacenamiento: preguntará de nuevo */ } }

export const MeContext = { current: null as Me['account'] | null }

/**
 * Puerta de entrada con cuenta real (CON-08): completar cuenta, crear o unirse a un hogar, elegir hogar o entrar.
 * El hogar activo se fija al cargar la app (store.ts), así que cambiarlo recarga la página.
 */
export function Entry({ name, onSignOut, children }: { name: string; onSignOut: () => void; children: ReactNode }) {
  const api = useMemo(() => createHouseholdApi({ baseUrl: import.meta.env.VITE_SYNC_URL ?? '' }), [])
  const [me, setMe] = useState<Me | null | undefined>(undefined)
  const [another, setAnother] = useState(false)
  const invited = location.hash.includes('invitacion=')

  const load = useCallback(async () => {
    const r = await api.me()
    setMe(r.ok ? r.data : null)
    if (r.ok) {
      MeContext.current = r.data.account
      adoptPreferences(r.data.account.preferences)
      onLookChange((p) => { void api.preferences(p) })
    }
  }, [api])
  useEffect(() => { void load() }, [load])

  const active = readActiveHousehold()
  const entry = me === undefined ? null : decideEntry({
    me: me && {
      username: me.account.username, ageBand: me.account.ageBand, askHousehold: me.account.preferences.askHousehold !== false,
      households: me.memberships.map((m) => ({ id: m.householdId, name: m.householdName, role: m.role })),
    },
    active, chosen: chosen(), invited,
  })

  const go = (h: EntryHousehold) => { markChosen(); saveActiveHousehold(h); location.reload() }
  // El servidor manda: si el hogar o el rol han cambiado desde la última vez, se guarda y se recarga.
  const target = entry?.step === 'enter' ? entry.household : null
  const stale = !!target && (target.id !== active?.id || target.name !== active.name || target.role !== active.role)
  useEffect(() => { if (stale && target) go(target) })

  // Sin red todavía no se sabe nada: si ya hay hogar en el dispositivo, se entra; si no, se espera.
  if (!entry) return active && chosen() ? children : <div className="app" aria-busy="true" />
  const setup = (cancel?: () => void) => (
    <HouseholdSetup api={api} isMinor={me?.account.isMinor} onCancel={cancel} onSignOut={onSignOut} onReady={() => { if (readActiveHousehold()?.id !== active?.id) { markChosen(); location.reload() } else { setAnother(false); void load() } }} />
  )
  if (another) return setup(() => setAnother(false))
  if (entry.step === 'account') return <AccountSetup api={api} name={name} onDone={() => void load()} onSignOut={onSignOut} />
  if (entry.step === 'setup') return setup()
  if (entry.step === 'choose') return <HouseholdChooser households={entry.households} onPick={go} onAnother={() => setAnother(true)} onSignOut={onSignOut} />
  if (entry.step === 'offline') {
    return (
      <AuthLayout tagline="Hace falta conexión la primera vez que entras.">
        <header className="ahead"><h1>Sin conexión</h1><p>No hemos podido comprobar tu cuenta. Revisa la conexión y vuelve a probar.</p></header>
        <div className="aform"><button type="button" className="abtn primary" onClick={() => { setMe(undefined); void load() }}>Reintentar</button></div>
        <p className="afoot"><button type="button" className="alink" onClick={onSignOut}>Cerrar sesión</button></p>
      </AuthLayout>
    )
  }
  if (stale) return <div className="app" aria-busy="true" />
  return children
}

/** Volver al selector de hogares (o a la única opción) la próxima vez que se pinte la app. */
export function leaveToChooser() {
  try { sessionStorage.removeItem(CHOSEN) } catch { /* nada que borrar */ }
  clearActiveHousehold()
  location.reload()
}
