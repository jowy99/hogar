import { useEffect, useState } from 'react'
import { Banner, GroupedSection, LargeTitleHeader, ListRow, Sheet, TextButton, HeaderButton } from '../ui'
import { useStore, syncNow, simulateConflictOnNextSync, resolveConflict, resetLocalData } from '../state/store'
import { APP_VERSION, updateNow, storageInfo } from '../pwa'
import { useUpdateAvailable } from '../state/useUpdate'
import { TODAY } from '../state/dates'
import { PerfilScreen } from './PerfilScreen'

const profileFromHash = () => {
  const m = location.hash.match(/^#ajustes\/perfil\/(.+)$/)
  return m ? decodeURIComponent(m[1]) : null
}

export function AjustesScreen({ onBack }: { onBack: () => void }) {
  const s = useStore()
  const update = useUpdateAvailable()
  const [storage, setStorage] = useState<{ persistent: boolean; usage: number; quota: number } | null>(null)
  const [showReset, setShowReset] = useState(false)
  const [conflictMsg, setConflictMsg] = useState('')
  const [profileId, setProfileId] = useState(profileFromHash)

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
    ? `Persistente: ${storage.persistent ? 'Sí' : 'No'} · ${mb(storage.usage)} MB de ${mb(storage.quota)} MB`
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
      <LargeTitleHeader title="Ajustes" leading={<HeaderButton label="Hoy" hidden={{ before: 'Volver a' }} onClick={onBack} back />} />

      {s.sync.conflicts.map((c) => (
        <Banner key={c.operation.operationId} tone="warn" actions={<>
          <TextButton onClick={() => void resolveConflict(c.operation.operationId, 'mine')}>Mantener el mío</TextButton>
          <TextButton onClick={() => void resolveConflict(c.operation.operationId, 'theirs')}>Usar el otro</TextButton>
        </>}>
          <strong>Otra persona cambió esto a la vez.</strong> Elige qué versión se queda.
        </Banner>
      ))}

      <GroupedSection header="Comensales">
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

      <GroupedSection header="App">
        <ListRow title="Versión" trailing={<span className="sub">{APP_VERSION}</span>} />
        {update && <ListRow title="Actualizar app" subtitle="Hay una versión nueva" link onClick={() => void updateNow()} />}
      </GroupedSection>

      <GroupedSection header="Almacenamiento">
        <ListRow title={storageRow} />
      </GroupedSection>

      <GroupedSection header="Sincronización">
        <ListRow title="Conexión" trailing={<span className="sub">{s.sync.online ? 'En línea' : 'Sin conexión'}</span>} />
        <ListRow title="Cambios sin enviar" trailing={<span className="sub">{s.sync.pending || 'Ninguno'}</span>} />
        <ListRow title="Conflictos" trailing={<span className="sub">{s.sync.conflicts.length || 'Ninguno'}</span>} />
        <ListRow title="Última sincronización" trailing={<span className="sub">{s.sync.lastSyncAt ? new Date(s.sync.lastSyncAt).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }) : 'Nunca'}</span>} />
        <ListRow title={<span className="accent-text">Sincronizar ahora</span>} onClick={handleSyncNow} />
        <ListRow title={<span className="accent-text">Simular conflicto en la próxima sincronización</span>} onClick={handleSimulateConflict} />
      </GroupedSection>
      {conflictMsg && <p className="hint" role="status">{conflictMsg}</p>}

      <GroupedSection header="Datos">
        <ListRow title={<span className="danger-text">Borrar datos locales</span>} onClick={() => setShowReset(true)} />
      </GroupedSection>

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
