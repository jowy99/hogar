import { useEffect, useState } from 'react'
import { Banner, GroupedSection, HeaderButton, Icon, LargeTitleHeader, ListRow, Sheet, TextButton } from '../ui'
import type { IconName } from '../ui'
import './AjustesScreen.css'
import { HOUSEHOLD, REMOTE, useStore, syncNow, simulateConflictOnNextSync, resolveConflict, resetLocalData } from '../state/store'
import { APP_VERSION, updateNow, storageInfo } from '../pwa'
import { useUpdateAvailable } from '../state/useUpdate'
import { TODAY } from '../state/dates'
import { readSession } from '../state/auth'
import { signOut } from '../state/authProvider'
import { PerfilScreen } from './PerfilScreen'
import { HouseholdSection } from './HouseholdSection'
import { LookPicker } from './LookPicker'
import { AccountSection } from './AccountSection'
import { MeContext } from './Entry'

const profileFromHash = () => {
  const m = location.hash.match(/^#ajustes\/perfil\/(.+)$/)
  return m ? decodeURIComponent(m[1]) : null
}

/** Sección abierta (`#ajustes/<id>`); un id desconocido muestra el índice. */
const sectionFromHash = () => {
  const id = location.hash.match(/^#ajustes\/([^/]+)$/)?.[1]
  return id && id in SECTION_META && (id !== 'hogar' || HOUSEHOLD.real) ? id : null
}

const SECTION_ORDER = ['apariencia', 'cuenta', 'hogar', 'comensales', 'datos', 'acerca'] as const

const SECTION_META: Record<string, { title: string; subtitle: string; icon: IconName }> = {
  apariencia: { title: 'Apariencia', subtitle: 'Tema, modo claro u oscuro', icon: 'pencil' },
  cuenta: { title: 'Cuenta', subtitle: '', icon: 'person' },
  hogar: { title: 'Hogar y personas', subtitle: 'Miembros, invitaciones y solicitudes', icon: 'list' },
  comensales: { title: 'Comensales', subtitle: 'Alergias, dietas y gustos', icon: 'fork' },
  datos: { title: 'Sincronización y datos', subtitle: 'Estado y almacenamiento', icon: 'cloud' },
  acerca: { title: 'Acerca de', subtitle: 'Versión y actualizaciones', icon: 'book' },
}

export function AjustesScreen() {
  const session = readSession()
  const s = useStore()
  const update = useUpdateAvailable()
  const [storage, setStorage] = useState<{ persistent: boolean; usage: number; quota: number } | null>(null)
  const [showReset, setShowReset] = useState(false)
  const [conflictMsg, setConflictMsg] = useState('')
  const [profileId, setProfileId] = useState(profileFromHash)
  const [section, setSection] = useState(sectionFromHash)

  useEffect(() => {
    const on = () => {
      setProfileId(profileFromHash())
      setSection(sectionFromHash())
    }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])

  useEffect(() => {
    void storageInfo().then(setStorage)
  }, [])

  const mb = (bytes: number) => (bytes / (1024 * 1024)).toFixed(1)
  const storageRow = storage
    ? `${mb(storage.usage)} MB usados · ${storage.persistent ? 'protegidos en este dispositivo' : 'el navegador podría borrarlos si le falta espacio'}`
    : 'Calculando…'

  const todayTask = s.tasks.find((t) => t.date === TODAY)

  const handleSyncNow = () => {
    void syncNow()
  }

  const handleSimulateConflict = () => {
    if (!todayTask) { setConflictMsg('No hay tarea de hoy para simular.'); return }
    void simulateConflictOnNextSync(todayTask.id)
    setConflictMsg('Conflicto preparado.')
    setTimeout(() => setConflictMsg(''), 3000)
  }

  if (profileId) return <PerfilScreen memberId={profileId} onBack={() => { location.hash = 'ajustes/comensales' }} />

  const profileSummary = (memberId: string) => {
    const p = s.profiles.find((x) => x.accountId === memberId)
    if (!p) return 'Sin alergias ni gustos'
    const r = p.restrictions.length
    const t = p.tastes.filter((x) => x.confirmed).length
    return [r ? `${r} ${r === 1 ? 'alergia o dieta' : 'alergias o dietas'}` : 'Sin alergias', `${t} ${t === 1 ? 'gusto' : 'gustos'}`].join(' · ')
  }

  const sections = SECTION_ORDER.filter((id) => id !== 'hogar' || HOUSEHOLD.real)

  const content = (id: string) => {
    switch (id) {
      case 'apariencia':
        return <LookPicker />
      case 'cuenta':
        return <>
          <AccountSection me={MeContext.current} />
          <GroupedSection header="Sesión" area="ajustes">
            <ListRow title={session?.name ?? 'Cuenta de prueba'} subtitle={session?.email ?? 'Sin sesión'} />
            <ListRow title={<span className="danger-text">Cerrar sesión</span>} onClick={() => {
              const n = s.sync.pending
              if (REMOTE && n > 0 && !confirm(`Hay ${n === 1 ? '1 cambio' : `${n} cambios`} sin enviar. Si cierras la sesión ahora se perderán. ¿Cerrar igualmente?`)) return
              void signOut().then(() => location.reload())
            }} />
          </GroupedSection>
        </>
      case 'hogar':
        return <HouseholdSection />
      case 'comensales':
        return (
          <GroupedSection header="Comensales" area="menu">
            {s.members.map((m) => (
              <ListRow
                key={m.id}
                leading={<span className="av" aria-hidden="true">{m.initial}</span>}
                title={m.name}
                subtitle={profileSummary(m.id)}
                link
                onClick={() => { location.hash = `ajustes/perfil/${encodeURIComponent(m.id)}` }}
              />
            ))}
          </GroupedSection>
        )
      case 'datos':
        return (
          <>
          <GroupedSection header="Sincronización" area="ajustes">
            <ListRow title="Estado" trailing={<span className="sub">{s.sync.online ? 'En línea' : 'Sin conexión'}{s.sync.lastSyncAt ? ` · ${new Date(s.sync.lastSyncAt).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}` : ''}</span>} />
            <ListRow title="Cambios sin enviar" trailing={<span className="sub">{s.sync.pending || 'Ninguno'}</span>} />
            <ListRow title={<span className="accent-text">Sincronizar ahora</span>} onClick={handleSyncNow} />
          </GroupedSection>
          <GroupedSection header="Este dispositivo" area="ajustes">
            <ListRow title="Almacenamiento" subtitle={storageRow} />
            <ListRow title="Conflictos sin resolver" trailing={<span className="sub">{s.sync.conflicts.length || 'Ninguno'}</span>} />
            {!REMOTE && <ListRow title={<span className="accent-text">Simular conflicto en la próxima sincronización</span>} onClick={handleSimulateConflict} />}
            <ListRow title={<span className="danger-text">Borrar datos locales</span>} onClick={() => setShowReset(true)} />
          </GroupedSection>
          </>
        )
      case 'acerca':
        return (
          <>
          <div className="about">
            <img className="about-mark" src={`${import.meta.env.BASE_URL}icons/icon-192.png`} alt="" width={96} height={96} />
            <h3>Organizador del hogar</h3>
            <p>{update ? 'Hay una versión nueva' : 'No hay actualizaciones pendientes'}</p>
            {update && <button type="button" tabIndex={0} className="about-btn" onClick={() => void updateNow()}>Actualizar</button>}
          </div>
          <GroupedSection header="Detalles" area="ajustes">
            <ListRow title="Versión" trailing={<span className="sub">{APP_VERSION.version}</span>} />
            <ListRow title="Compilación" trailing={<span className="sub">{APP_VERSION.build}</span>} />
            <ListRow title="Fecha" trailing={<span className="sub">{APP_VERSION.builtAt ? new Date(APP_VERSION.builtAt).toLocaleString('es-ES', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Desconocida'}</span>} />
          </GroupedSection>
          <p className="hint">Iconos: Solar de 480 Design (CC BY 4.0), Phosphor y Fluent (MIT).</p>
          </>
        )
      default:
        return null
    }
  }

  return (
    <>
      <LargeTitleHeader
        eyebrow={section ? undefined : HOUSEHOLD.name}
        title={section ? SECTION_META[section].title : 'Ajustes'}
        inline={!!section}
        leading={section && <HeaderButton label="Ajustes" hidden={{ before: 'Volver a' }} onClick={() => { location.hash = 'ajustes' }} back />}
      />

      {s.sync.conflicts.map((c) => (
        <Banner key={c.operation.operationId} tone="warn" actions={<>
          <TextButton onClick={() => void resolveConflict(c.operation.operationId, 'mine')}>Mantener el mío</TextButton>
          <TextButton onClick={() => void resolveConflict(c.operation.operationId, 'theirs')}>Usar el otro</TextButton>
        </>}>
          <strong>Otra persona cambió esto a la vez.</strong> Elige qué versión se queda.
        </Banner>
      ))}

      <div className="aj" data-section={section ?? ''}>
        <nav className="aj-menu" aria-label="Secciones de ajustes">
          {sections.map((id) => {
            const meta = SECTION_META[id]
            return (
              <button key={id} type="button" tabIndex={0} className="aj-item" aria-current={id === (section ?? 'apariencia') ? 'page' : undefined} onClick={() => { location.hash = `ajustes/${id}` }}>
                <span className="aj-ic" aria-hidden="true"><Icon name={meta.icon} /></span>
                <span className="aj-t"><b>{meta.title}</b><small>{id === 'cuenta' ? session?.email ?? 'Sin sesión' : meta.subtitle}</small></span>
                <Icon name="chev" className="aj-chev" />
              </button>
            )
          })}
        </nav>
        {/* En escritorio el índice convive con una sección; sin elegir, Apariencia. */}
        <div className="aj-body">
          {section === 'datos' && conflictMsg && <p className="hint" role="status">{conflictMsg}</p>}
          {content(section ?? 'apariencia')}
        </div>
      </div>

      <Sheet
        open={showReset}
        title="¿Borrar los datos de este dispositivo?"
        onCancel={() => setShowReset(false)}
        onConfirm={() => { void resetLocalData(); setShowReset(false) }}
        confirmLabel="Borrar"
      >
        <p className="hint">Se perderán los cambios sin enviar y las fotos que aún no se han enviado.</p>
      </Sheet>
    </>
  )
}
