import { useEffect, useState } from 'react'
import { HomeButton, HomeContext, PlateDefs, Scene, Sidebar, TabBar, UpdatePill, type NavItem, type Place } from './ui'
import { useLook } from './state/look'
import { useUpdateAvailable } from './state/useUpdate'
import { updateNow } from './pwa'
import './App.css'
import { HOUSEHOLD, REMOTE, syncNow, useStore } from './state/store'
import { readActiveHousehold } from './state/household'
import { signOut } from './state/authProvider'
import { HouseholdSetup } from './screens/HouseholdSetup'
import { readSession, clearSession } from './state/auth'
import { AuthScreen, BrandMark } from './screens/AuthScreen'
import { LockedScreen } from './screens/LockedScreen'
import { HoyScreen } from './screens/HoyScreen'
import { TareasScreen } from './screens/TareasScreen'
import { MenuScreen } from './screens/MenuScreen'
import { CompraScreen } from './screens/CompraScreen'
import { RecetasScreen } from './screens/RecetasScreen'
import { openRecipe } from './state/recipeOrigin'
import { AjustesScreen } from './screens/AjustesScreen'

export type Tab = 'hoy' | 'tareas' | 'menu' | 'compra' | 'recetas' | 'ajustes'

const NAV: NavItem<Tab>[] = [
  { id: 'hoy', label: 'Hoy', icon: 'cal' },
  { id: 'tareas', label: 'Tareas', icon: 'list' },
  { id: 'menu', label: 'Menú', icon: 'fork' },
  { id: 'compra', label: 'Compra', icon: 'cart' },
  { id: 'recetas', label: 'Recetas', icon: 'book' },
]
const TABS: Tab[] = [...NAV.map((n) => n.id), 'ajustes']

const fromHash = (): Tab => {
  const h = location.hash.slice(1).split('/')[0] as Tab
  return TABS.includes(h) ? h : 'hoy'
}

export default function App() {
  const [session] = useState(readSession)
  const s = useStore()
  const [tab, setTab] = useState<Tab>(fromHash)
  const update = useUpdateAvailable()
  const look = useLook()

  useEffect(() => {
    const on = () => setTab(fromHash())
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])

  useEffect(() => {
    // Solo si había sesión: sin ella, un 401 es lo esperado y recargar crearía un bucle.
    const caducada = () => { if (!readSession()) return; clearSession(); location.reload() }
    globalThis.addEventListener('sesion-caducada', caducada)
    return () => globalThis.removeEventListener('sesion-caducada', caducada)
  }, [])

  const go = (t: Tab) => {
    location.hash = t
    window.scrollTo({ top: 0 })
  }

  const needsLogin = !session && !import.meta.env.VITE_TEST_ACCOUNT
  if (needsLogin) return <AuthScreen onSignedIn={() => location.reload()} />
  // Con servidor real, una cuenta sin hogar elegido crea uno o se une con una invitación (CON-07).
  if (REMOTE && session && !import.meta.env.VITE_TEST_ACCOUNT && !readActiveHousehold()) {
    return <HouseholdSetup onReady={() => location.reload()} onSignOut={() => { void signOut().then(() => location.reload()) }} />
  }

  if (!s.ready) return <div className="app" aria-busy="true" />

  const syncText = !s.sync.online ? 'Sin conexión' : s.sync.pending ? `${s.sync.pending} sin enviar` : 'Al día'
  const home = { household: HOUSEHOLD.name, initial: (HOUSEHOLD.name.trim()[0] ?? 'H').toUpperCase(), status: syncText, offline: !s.sync.online, current: tab === 'ajustes', onOpen: () => go('ajustes') }

  return (
    <HomeContext.Provider value={home}>
    <div className="app shell">
      <PlateDefs />
      {look.skin === 'postal' && <Scene place={look.id as Place} tall={tab === 'hoy'} />}
      <Sidebar title={<span className="abrand"><BrandMark /><span>Organizador del hogar</span></span>} items={NAV} value={tab} onChange={go} footer={<HomeButton full />} />
      <main className="content">
        {s.error && <div className="banner warn" role="alert">{s.error}</div>}
        {s.accessRevoked || s.copyExpired ? (
          <LockedScreen reason={s.accessRevoked ? 'revoked' : 'expired'} online={s.sync.online} onRetry={() => void syncNow()} />
        ) : <>
        {tab === 'hoy' && <HoyScreen />}
        {tab === 'tareas' && <TareasScreen />}
        {tab === 'menu' && <MenuScreen onOpenRecipe={(id) => openRecipe(id, 'menu')} />}
        {tab === 'compra' && <CompraScreen />}
        {tab === 'recetas' && <RecetasScreen />}
        {tab === 'ajustes' && <AjustesScreen />}
        </>}
      </main>
      <UpdatePill visible={update} pending={s.sync.pending} onUpdate={() => void updateNow()} />
      <TabBar items={NAV} value={tab} onChange={go} />
    </div>
    </HomeContext.Provider>
  )
}
