import { useEffect, useRef, useState } from 'react'
import { ChatIcon, HomeButton, HomeContext, PlateDefs, Scene, Sidebar, TabBar, UpdatePill, type NavItem, type Place } from './ui'
import { useLook } from './state/look'
import { useUpdateAvailable } from './state/useUpdate'
import { updateNow } from './pwa'
import './App.css'
import { HOUSEHOLD, ME, REMOTE, syncNow, useStore } from './state/store'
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
import { startRouteTransitions, useRoute } from './state/route'
import { AjustesScreen } from './screens/AjustesScreen'
import { Chat, type ChatTurn } from './screens/Chat'

export type Tab = 'hoy' | 'tareas' | 'menu' | 'compra' | 'recetas' | 'ajustes' | 'chat'

const NAV: NavItem<Tab>[] = [
  { id: 'hoy', label: 'Hoy', icon: 'hoy' },
  { id: 'tareas', label: 'Tareas', icon: 'tareas' },
  { id: 'chat', label: 'Chat', icon: 'chat' },
  { id: 'menu', label: 'Menú', icon: 'menu' },
  { id: 'compra', label: 'Compra', icon: 'compra' },
  { id: 'recetas', label: 'Recetas', icon: 'recetas' },
]
const TABS: Tab[] = [...NAV.map((n) => n.id), 'ajustes']

const fromHash = (hash: string): Tab => {
  const h = hash.slice(1).split('/')[0] as Tab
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
  const route = useRoute()
  const tab = fromHash(route)
  const prevTab = useRef<Tab>(tab)
  // La conversación vive aquí: se conserva al cambiar de sección y se borra al recargar.
  const [turns, setTurns] = useState<ChatTurn[]>([])
  const back = useRef<Tab>('hoy')
  // Menores fuera del chat hasta la revisión legal.
  const canChat = !s.accessRevoked && !s.copyExpired && s.members.find((m) => m.id === ME)?.role !== 'menor'
  const update = useUpdateAvailable()
  const look = useLook()

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        if (!canChat || document.querySelector('.sheet.open, .cook')) return
        e.preventDefault()
        location.hash = 'chat'
      }
    }
    globalThis.addEventListener('keydown', onKey)
    return () => globalThis.removeEventListener('keydown', onKey)
  }, [canChat])

  useEffect(() => startRouteTransitions(), [])
  useEffect(() => {
    if (prevTab.current !== tab && prevTab.current !== 'chat') back.current = prevTab.current
    prevTab.current = tab
  }, [tab])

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

  const chatting = tab === 'chat' && canChat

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
      <Sidebar title={<span className="abrand"><BrandMark /><span>Organizador del hogar</span></span>} items={NAV.filter((n) => n.id !== 'chat' || canChat)} value={tab} onChange={go} footer={<HomeButton full />} />
      <main className="content">
        {s.error && <div className="banner warn" role="alert">{s.error}</div>}
        {s.accessRevoked || s.copyExpired ? (
          <LockedScreen reason={s.accessRevoked ? 'revoked' : 'expired'} online={s.sync.online} onRetry={() => void syncNow()} />
        ) : <>
        {chatting && <Chat turns={turns} setTurns={setTurns} onClose={() => go(back.current)} />}
        {(tab === 'hoy' || (tab === 'chat' && !canChat)) && <HoyScreen />}
        {tab === 'tareas' && <TareasScreen />}
        {tab === 'menu' && <MenuScreen onOpenRecipe={(id) => openRecipe(id, 'menu')} />}
        {tab === 'compra' && <CompraScreen />}
        {tab === 'recetas' && <RecetasScreen />}
        {tab === 'ajustes' && <AjustesScreen />}
        </>}
      </main>
      <UpdatePill visible={update} pending={s.sync.pending} onUpdate={() => void updateNow()} />
      {!chatting && <TabBar items={NAV.filter((n) => n.id !== 'recetas' && n.id !== 'chat')} value={tab === 'recetas' ? 'menu' : tab} onChange={go} center={!canChat ? undefined : { label: 'Chat', icon: <ChatIcon />, onClick: () => go('chat') }} />}
    </div>
    </HomeContext.Provider>
  )
}
