import { useEffect, useState } from 'react'
import { Banner, GroupedSection, LargeTitleHeader, ListRow, SegmentedControl, Sheet, TextButton, areaStyle } from '../ui'
import './columns.css'
import { HOUSEHOLD, REMOTE, useStore, syncNow, simulateConflictOnNextSync, resolveConflict, resetLocalData } from '../state/store'
import { APP_VERSION, updateNow, storageInfo } from '../pwa'
import { useUpdateAvailable } from '../state/useUpdate'
import { TODAY } from '../state/dates'
import { readSession } from '../state/auth'
import { signOut } from '../state/authProvider'
import { PerfilScreen } from './PerfilScreen'
import { HouseholdSection } from './HouseholdSection'

const profileFromHash = () => {
  const m = location.hash.match(/^#ajustes\/perfil\/(.+)$/)
  return m ? decodeURIComponent(m[1]) : null
}

export function AjustesScreen() {
  const session = readSession()
  const s = useStore()
  const update = useUpdateAvailable()
  const [storage, setStorage] = useState<{ persistent: boolean; usage: number; quota: number } | null>(null)
  const [showReset, setShowReset] = useState(false)
  const [conflictMsg, setConflictMsg] = useState('')
  const [profileId, setProfileId] = useState(profileFromHash)
  const [theme, setTheme] = useState<'system' | 'light' | 'dark'>(() => {
    try { const t = localStorage.getItem('tema'); return t === 'light' || t === 'dark' ? t : 'system' } catch { return 'system' }
  })

  const applyTheme = (v: 'system' | 'light' | 'dark') => {
    setTheme(v)
    if (v === 'system') { delete document.documentElement.dataset.theme; localStorage.removeItem('tema') }
    else { document.documentElement.dataset.theme = v; try { localStorage.setItem('tema', v) } catch { /* bloqueado */ } }
  }

  useEffect(() => {
    const on = () => setProfileId(profileFromHash())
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

  if (profileId) return <PerfilScreen memberId={profileId} onBack={() => { location.hash = 'ajustes' }} />

  const profileSummary = (memberId: string) => {
    const p = s.profiles.find((x) => x.accountId === memberId)
    if (!p) return 'Sin alergias ni gustos'
    const r = p.restrictions.length
    const t = p.tastes.filter((x) => x.confirmed).length
    return [r ? `${r} ${r === 1 ? 'alergia o dieta' : 'alergias o dietas'}` : 'Sin alergias', `${t} ${t === 1 ? 'gusto' : 'gustos'}`].join(' · ')
  }

  return (
    <>
      <LargeTitleHeader eyebrow={HOUSEHOLD.name} title="Ajustes" />

      {s.sync.conflicts.map((c) => (
        <Banner key={c.operation.operationId} tone="warn" actions={<>
          <TextButton onClick={() => void resolveConflict(c.operation.operationId, 'mine')}>Mantener el mío</TextButton>
          <TextButton onClick={() => void resolveConflict(c.operation.operationId, 'theirs')}>Usar el otro</TextButton>
        </>}>
          <strong>Otra persona cambió esto a la vez.</strong> Elige qué versión se queda.
        </Banner>
      ))}

      <section className="gsec" style={areaStyle('ajustes')}>
        <h3 className="ghead">Apariencia</h3>
        <SegmentedControl label="Tema" value={theme} onChange={applyTheme} options={[{ value: 'system', label: 'Sistema' }, { value: 'light', label: 'Claro' }, { value: 'dark', label: 'Oscuro' }]} />
      </section>

      <GroupedSection header="Cuenta" area="ajustes">
        <ListRow title={session?.name ?? 'Cuenta de prueba'} subtitle={session?.email ?? 'Sin sesión'} />
        <ListRow title={<span className="danger-text">Cerrar sesión</span>} onClick={() => {
          const n = s.sync.pending
          if (REMOTE && n > 0 && !confirm(`Hay ${n === 1 ? '1 cambio' : `${n} cambios`} sin enviar. Si cierras la sesión ahora se perderán. ¿Cerrar igualmente?`)) return
          void signOut().then(() => location.reload())
        }} />
      </GroupedSection>

      <HouseholdSection />

      <div className="cols-2">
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

        <GroupedSection header="Sincronización" area="ajustes">
          <ListRow title="Estado" trailing={<span className="sub">{s.sync.online ? 'En línea' : 'Sin conexión'}{s.sync.lastSyncAt ? ` · ${new Date(s.sync.lastSyncAt).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}` : ''}</span>} />
          <ListRow title="Cambios sin enviar" trailing={<span className="sub">{s.sync.pending || 'Ninguno'}</span>} />
          <ListRow title={<span className="accent-text">Sincronizar ahora</span>} onClick={handleSyncNow} />
        </GroupedSection>
      </div>

      {/* Datos técnicos y acciones raras, fuera de la vista principal. */}
      <details className="advanced">
        <summary>Avanzado</summary>
        <div className="cols-2">
          <GroupedSection header="App" area="ajustes">
            <ListRow title="Versión" trailing={<span className="sub">{APP_VERSION}</span>} />
            {update && <ListRow title="Actualizar app" subtitle="Hay una versión nueva" link onClick={() => void updateNow()} />}
            <ListRow title="Almacenamiento" subtitle={storageRow} />
          </GroupedSection>
          <GroupedSection header="Datos de este dispositivo" area="ajustes">
            <ListRow title="Conflictos sin resolver" trailing={<span className="sub">{s.sync.conflicts.length || 'Ninguno'}</span>} />
            <ListRow title={<span className="accent-text">Simular conflicto en la próxima sincronización</span>} onClick={handleSimulateConflict} />
            <ListRow title={<span className="danger-text">Borrar datos locales</span>} onClick={() => setShowReset(true)} />
          </GroupedSection>
        </div>
        {conflictMsg && <p className="hint" role="status">{conflictMsg}</p>}
      </details>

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
