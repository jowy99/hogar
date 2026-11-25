import { useEffect, useState } from 'react'
import { Icon, HomeButton, HomeContext, PlateDefs, Scene, Sidebar, TabBar, UpdatePill, type NavItem, type Place } from './ui'
import { useLook } from './state/look'
import { useUpdateAvailable } from './state/useUpdate'
import { updateNow } from './pwa'
import './App.css'
import { HOUSEHOLD, REMOTE, syncNow, useStore } from './state/store'
import { signOut } from './state/authProvider'
import { Entry } from './screens/Entry'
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
import { Ask } from './screens/Ask'

export type Tab = 'hoy' | 'tareas' | 'menu' | 'compra' | 'recetas' | 'ajustes'

const NAV: NavItem<Tab>[] = [
  { id: 'hoy', label: 'Hoy', icon: 'home' },
  { id: 'tareas', label: 'Tareas', icon: 'tasks' },
  { id: 'menu', label: 'Menú', icon: 'fork' },
  { id: 'compra', label: 'Compra', icon: 'cart' },
  { id: 'recetas', label: 'Recetas', icon: 'book' },
]
const TABS: Tab[] = [...NAV.map((n) => n.id), 'ajustes']

const fromHash = (): Tab => {
  const h = location.hash.slice(1).split('/')[0] as Tab
  return TABS.includes(h) ? h : 'hoy'
}

/** Con cuenta real, antes de la app va la puerta de entrada: completar cuenta, elegir hogar… (CON-08). */
export default function App() {
  const [session] = useState(readSession)
  if (REMOTE && session && !import.meta.env.VITE_TEST_ACCOUNT) {
    return <Entry name={session.name} onSignOut={() => { void signOut().then(() => location.reload()) }}><Home /></Entry>
  }
  return <Home />
}

function Home() {
  const [session] = useState(readSession)
  const s = useStore()
  const [tab, setTab] = useState<Tab>(fromHash)
  const [asking, setAsking] = useState(false)
  const update = useUpdateAvailable()
  const look = useLook()

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        if (document.querySelector('.sheet.open, .cook')) return
        e.preventDefault()
        setAsking(true)
      }
    }
    globalThis.addEventListener('keydown', onKey)
    return () => globalThis.removeEventListener('keydown', onKey)
  }, [])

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
  if (!s.ready) return <div className="app" aria-busy="true" />

  const syncText = !s.sync.online ? 'Sin conexión' : s.sync.pending ? `${s.sync.pending} sin enviar` : 'Al día'
  const home = { household: HOUSEHOLD.name, initial: (HOUSEHOLD.name.trim()[0] ?? 'H').toUpperCase(), status: syncText, offline: !s.sync.online, current: tab === 'ajustes', onOpen: () => go('ajustes') }

  return (
    <HomeContext.Provider value={home}>
    <div className="app shell">
      <PlateDefs />
      {look.skin === 'postal' && tab === 'hoy' && <Scene place={look.id as Place} tall />}
      <Sidebar title={<span className="abrand"><BrandMark /><span>Organizador del hogar</span></span>} items={NAV} value={tab} onChange={go} footer={<HomeButton full />} />
      <main className="content">
        {!s.accessRevoked && !s.copyExpired && <button type="button" tabIndex={0} className="askbar" onClick={() => setAsking(true)}><Icon name="plus" /><span>Añade tareas, compra, comidas…</span><kbd aria-hidden="true">{/Mac|iPhone|iPad/.test(navigator.userAgent) ? '⌘K' : 'Ctrl K'}</kbd></button>}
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
      <TabBar items={NAV.filter((n) => n.id !== 'recetas')} value={tab === 'recetas' ? 'menu' : tab} onChange={go} center={s.accessRevoked || s.copyExpired ? undefined : { label: 'Añadir', icon: <Icon name="plus" />, onClick: () => setAsking(true) }} />
      <Ask open={asking} first={tab === 'compra' ? 'item' : tab === 'menu' ? 'meal' : tab === 'recetas' ? 'recipe' : 'task'} onClose={() => setAsking(false)} />
    </div>
    </HomeContext.Provider>
  )
}
