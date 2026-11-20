import { useMemo, useState, useEffect } from 'react'
import { HOUSEHOLD, ME, syncNow } from '../state/store'
import { createHouseholdApi, type Member } from '../state/householdApi'
import { clearActiveHousehold } from '../state/household'
import { GroupedSection, ListRow, Sheet } from '../ui'

const ROLE = { admin: 'Administra el hogar', adult: 'Adulto', minor: 'Menor' }

export function HouseholdSection() {
  const api = useMemo(() => createHouseholdApi({ baseUrl: import.meta.env.VITE_SYNC_URL ?? '' }), [])

  const [members, setMembers] = useState<Member[] | null>(null)
  const [invitations, setInvitations] = useState<Array<{ id: string; role: string; expiresAt: string }> | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [link, setLink] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [editing, setEditing] = useState<Member | null>(null)

  const load = () => {
    api.members(HOUSEHOLD.id).then((r) => {
      if (!r.ok) { setError(r.error); return }
      setMembers(r.data)
      if (HOUSEHOLD.role === 'admin') {
        api.invitations(HOUSEHOLD.id).then((ir) => {
          if (!ir.ok) { setError(ir.error); return }
          setInvitations(ir.data)
        })
      }
    }).catch(() => setError('No se pudieron cargar los datos.'))
  }

  useEffect(() => {
    if (!HOUSEHOLD.real) return
    load()
  }, [])

  if (!HOUSEHOLD.real) return null

  const isAdmin = HOUSEHOLD.role === 'admin'

  const invite = () => {
    setError('')
    setBusy(true)
    api.invite(HOUSEHOLD.id, 'adult').then((r) => {
      setBusy(false)
      if (!r.ok) { setError(r.error); return }
      setLink(r.data.url)
      load()
    })
  }

  const leave = () => {
    if (!confirm(`¿Salir de ${HOUSEHOLD.name}? Dejarás de ver sus tareas, menú, compra y agenda.`)) return
    setError('')
    setBusy(true)
    api.remove(HOUSEHOLD.id, ME).then((r) => {
      setBusy(false)
      if (!r.ok) { setError(r.error); return }
      clearActiveHousehold()
      location.reload()
    })
  }

  return (
    <>
      <GroupedSection header="Personas del hogar" area="ajustes">
        {members === null && <ListRow title="Cargando…" />}
        {members !== null && members.map((m) => (
          <ListRow
            key={m.accountId}
            title={m.accountId === ME ? `${m.name} (tú)` : m.name}
            subtitle={ROLE[m.role]}
            onClick={isAdmin && m.accountId !== ME && !busy ? () => setEditing(m) : undefined}
            link={isAdmin && m.accountId !== ME}
          />
        ))}
        {isAdmin && <ListRow title="Invitar a alguien" onClick={busy ? undefined : invite} />}
      </GroupedSection>

      {link && (
        <p className="hint" role="status">
          Enlace de invitación (caduca en 7 días y sirve una vez):{' '}
          <code className="hlink">{link}</code>
          <br />
          <button type="button" className="alink" disabled={busy} onClick={() => {
            navigator.clipboard.writeText(link).then(() => {
              setCopied(true)
              setTimeout(() => setCopied(false), 2000)
            })
          }}>
            {copied ? 'Copiado' : 'Copiar enlace'}
          </button>
          {typeof navigator.share === 'function' && (
            <button type="button" className="alink" disabled={busy} onClick={() => {
              navigator.share({ title: `Únete a ${HOUSEHOLD.name}`, url: link }).catch(() => {})
            }}>
              Compartir
            </button>
          )}
        </p>
      )}

      {isAdmin && invitations && invitations.length > 0 && (
        <GroupedSection header="Invitaciones pendientes" area="ajustes">
          {invitations.map((inv) => (
            <ListRow
              key={inv.id}
              title={`Invitación como ${inv.role === 'admin' ? 'administrador' : 'adulto'}`}
              subtitle={`Caduca el ${new Date(inv.expiresAt).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })}`}
              trailing={<button type="button" className="alink" disabled={busy} onClick={async () => { setError(''); const r = await api.revoke(HOUSEHOLD.id, inv.id); if (!r.ok) setError(r.error); load() }}>Anular</button>}
            />
          ))}
        </GroupedSection>
      )}

      <GroupedSection area="ajustes">
        <ListRow title={<span className="danger-text">Salir de {HOUSEHOLD.name}</span>} onClick={busy ? undefined : leave} />
      </GroupedSection>

      {error && !editing && <p className="hint form-error" role="alert">{error}</p>}

      <Sheet
        open={!!editing}
        title={editing?.name ?? ''}
        onCancel={() => { setEditing(null); setError('') }}
        onConfirm={() => setEditing(null)}
        confirmLabel="Hecho"
      >
        {editing && (
          <>
            <p className="hint">Cambiar rol de {editing.name}</p>
            {[{ role: 'adult' as const, label: 'Adulto' }, { role: 'admin' as const, label: 'Administra el hogar' }].map(({ role, label }) => (
              <ListRow
                key={role}
                title={label}
                checked={editing.role === role}
                onCheck={async () => {
                  setError('')
                  setBusy(true)
                  const r = await api.setRole(HOUSEHOLD.id, editing.accountId, role)
                  setBusy(false)
                  if (!r.ok) { setError(r.error); return }
                  setEditing(null)
                  load()
                  void syncNow()
                }}
              />
            ))}
            <ListRow
              title={<span className="danger-text">Quitar del hogar</span>}
              onClick={async () => {
                if (!confirm(`¿Quitar a ${editing.name} del hogar?`)) return
                setError('')
                setBusy(true)
                const r = await api.remove(HOUSEHOLD.id, editing.accountId)
                setBusy(false)
                if (!r.ok) { setError(r.error); return }
                setEditing(null)
                load()
                void syncNow()
              }}
            />
            {error && <p className="hint form-error" role="alert">{error}</p>}
          </>
        )}
      </Sheet>
    </>
  )
}
