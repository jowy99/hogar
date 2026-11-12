import { useEffect, useState } from 'react'
import { Sidebar, TabBar, UpdatePill, type NavItem } from './ui'
import { useUpdateAvailable } from './state/useUpdate'
import { updateNow } from './pwa'
import { Icon } from './ui'
import './App.css'
import { syncNow, useStore } from './state/store'
import { LockedScreen } from './screens/LockedScreen'
import { HoyScreen } from './screens/HoyScreen'
import { TareasScreen } from './screens/TareasScreen'
import { MenuScreen } from './screens/MenuScreen'
import { CompraScreen } from './screens/CompraScreen'
import { RecetasScreen } from './screens/RecetasScreen'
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
  const s = useStore()
  const [tab, setTab] = useState<Tab>(fromHash)
  const update = useUpdateAvailable()

  useEffect(() => {
    const on = () => setTab(fromHash())
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])

  const go = (t: Tab) => {
    location.hash = t
    window.scrollTo({ top: 0 })
  }

  if (!s.ready) return <div className="app" aria-busy="true" />

  const syncText = !s.sync.online ? 'Sin conexión' : s.sync.pending ? `${s.sync.pending} sin enviar` : 'Al día'

  return (
    <div className="app shell">
      <Sidebar
        title="Hogar Ana"
        items={[...NAV, { id: 'ajustes', label: 'Ajustes', icon: 'gear' }]}
        value={tab}
        onChange={go}
        footer={<>{!s.sync.online && <Icon name="cloud" />}{syncText}</>}
      />
      <main className="content">
        {s.error && <div className="banner warn" role="alert">{s.error}</div>}
        {s.accessRevoked || s.copyExpired ? (
          <LockedScreen reason={s.accessRevoked ? 'revoked' : 'expired'} online={s.sync.online} onRetry={() => void syncNow()} />
        ) : <>
        {tab === 'hoy' && <HoyScreen onOpenSettings={() => go('ajustes')} />}
        {tab === 'tareas' && <TareasScreen />}
        {tab === 'menu' && <MenuScreen onOpenRecipe={(id) => { location.hash = `recetas/${id}` }} />}
        {tab === 'compra' && <CompraScreen />}
        {tab === 'recetas' && <RecetasScreen />}
        {tab === 'ajustes' && <AjustesScreen onBack={() => go('hoy')} />}
        </>}
      </main>
      <UpdatePill visible={update} pending={s.sync.pending} onUpdate={() => void updateNow()} />
      <TabBar items={NAV} value={tab === 'ajustes' ? 'hoy' : tab} onChange={go} />
    </div>
  )
}
