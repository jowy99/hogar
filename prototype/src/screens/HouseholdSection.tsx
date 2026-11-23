import { useMemo, useState, useEffect, useRef } from 'react'
import { HOUSEHOLD, ME, syncNow } from '../state/store'
import { createHouseholdApi, type Member, KINSHIP_LABEL, type JoinRequest } from '../state/householdApi'
import { clearActiveHousehold } from '../state/household'
import { GroupedSection, ListRow, Sheet, Chip, ChipBar, TextButton } from '../ui'

const ROLE = { admin: 'Administra el hogar', adult: 'Adulto', minor: 'Menor' }

export function HouseholdSection() {
  const api = useMemo(() => createHouseholdApi({ baseUrl: import.meta.env.VITE_SYNC_URL ?? '' }), [])

  const [members, setMembers] = useState<Member[] | null>(null)
  const [joinRequests, setJoinRequests] = useState<JoinRequest[]>([])
  const [invitations, setInvitations] = useState<Array<{ id: string; kind?: 'link' | 'code'; role: string; expiresAt: string }>>([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [link, setLink] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [editing, setEditing] = useState<Member | null>(null)

  // Estado para "Invitar con enlace"
  const [choosing, setChoosing] = useState(false)
  // Estado para "Invitar con código"
  const [code, setCode] = useState<string | null>(null)

  // Estado para aceptar solicitud
  const [accepting, setAccepting] = useState<JoinRequest | null>(null)
  const [acceptRole, setAcceptRole] = useState<'adult' | 'minor'>('adult')

  const load = () => {
    api.members(HOUSEHOLD.id).then((r) => {
      if (!r.ok) { setError(r.error); return }
      setMembers(r.data)
      if (HOUSEHOLD.role === 'admin') {
        api.joinRequests(HOUSEHOLD.id).then((jr) => {
          if (!jr.ok) { setError(jr.error); return }
          setJoinRequests(jr.data)
        })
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

  // Polling cada 20 s mientras la sección está montada
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  useEffect(() => {
    if (!HOUSEHOLD.real || HOUSEHOLD.role !== 'admin') return
    intervalRef.current = setInterval(() => {
      api.joinRequests(HOUSEHOLD.id).then((jr) => {
        if (jr.ok) setJoinRequests(jr.data)
      }).catch(() => {})
    }, 20_000)
    return () => { if (intervalRef.current) clearInterval(intervalRef.current) }
  }, [HOUSEHOLD.real, HOUSEHOLD.role, api])

  // Recargar al volver la pestaña
  useEffect(() => {
    const onVisible = () => { if (document.visibilityState === 'visible') load() }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [])

  if (!HOUSEHOLD.real) return null

  const isAdmin = HOUSEHOLD.role === 'admin'

  const inviteLink = (role: 'admin' | 'adult' | 'minor') => {
    setError('')
    setBusy(true)
    setChoosing(false)
    api.invite(HOUSEHOLD.id, role).then((r) => {
      setBusy(false)
      if (!r.ok) { setError(r.error); return }
      setLink(r.data.url)
      load()
    })
  }

  const inviteCode = () => {
    setError('')
    setBusy(true)
    setCode(null)
    api.createCode(HOUSEHOLD.id).then((r) => {
      setBusy(false)
      if (!r.ok) { setError(r.error); return }
      setCode(r.data.code.value)
      load()
    })
  }

  const shareCode = async (value: string) => {
    if (typeof navigator.share === 'function') {
      try { await navigator.share({ title: `Código para ${HOUSEHOLD.name}`, text: value }) } catch { /* user cancelled */ }
    }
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
            title={`${m.name}${m.username ? ` @${m.username}` : ''}${m.accountId === ME ? ' (tú)' : ''}`}
            subtitle={[ROLE[m.role], m.kinship && KINSHIP_LABEL[m.kinship]].filter(Boolean).join(' · ')}
            onClick={isAdmin && m.accountId !== ME && !busy ? () => setEditing(m) : undefined}
            link={isAdmin && m.accountId !== ME}
          />
        ))}
      </GroupedSection>

      {isAdmin && joinRequests.length > 0 && (
        <GroupedSection header="Quieren entrar" area="ajustes">
          {joinRequests.map((r) => (
            <ListRow
              key={r.id}
              title={`${r.name}${r.username ? ` @${r.username}` : ''}`}
              subtitle={`${KINSHIP_LABEL[r.kinship]} · pide entrar como ${r.proposedRole === 'minor' ? 'menor' : 'persona adulta'}${r.isMinor ? ' · declara entre 14 y 17 años' : ''}`}
              trailing={
                <span className="taste-actions">
                  <TextButton onClick={() => {
                    setAccepting(r)
                    setAcceptRole(r.proposedRole)
                  }}>Aceptar</TextButton>
                  <TextButton danger onClick={() => {
                    if (!confirm(`¿Rechazar a ${r.name}?`)) return
                    setError('')
                    setBusy(true)
                    api.decide(HOUSEHOLD.id, r.id, false).then((dr) => {
                      setBusy(false)
                      if (!dr.ok) { setError(dr.error); return }
                      load()
                      void syncNow()
                    })
                  }}>Rechazar</TextButton>
                </span>
              }
            />
          ))}
        </GroupedSection>
      )}

      {isAdmin && (
        <GroupedSection header="Invitar" area="ajustes">
          <ListRow
            title="Invitar con un enlace"
            subtitle="Entra directamente; sirve una vez y caduca en 7 días"
            onClick={busy ? undefined : () => setChoosing(!choosing)}
          />
          {choosing && (
            <div style={{ padding: '0 var(--sp-4) var(--sp-4)' }}>
              <ChipBar label="Con qué permiso entra">
                <Chip label="Adulto" selected={false} onToggle={() => inviteLink('adult')} />
                <Chip label="Menor" selected={false} onToggle={() => inviteLink('minor')} />
                <Chip label="Administra el hogar" selected={false} onToggle={() => inviteLink('admin')} />
              </ChipBar>
            </div>
          )}
          <ListRow
            title="Invitar con un código"
            subtitle="Tendrás que aceptar a quien lo use; sirve una vez y caduca en 48 horas"
            onClick={busy ? undefined : inviteCode}
          />
          {code && (
            <div style={{ padding: '0 var(--sp-4) var(--sp-4)' }}>
              <output className="hcode">{code}</output>
              <div style={{ display: 'flex', gap: 'var(--sp-4)', marginTop: 'var(--sp-2)' }}>
                <button type="button" className="alink" disabled={busy} onClick={() => {
                  navigator.clipboard.writeText(code).then(() => {
                    setCopied(true)
                    setTimeout(() => setCopied(false), 2000)
                  })
                }}>
                  {copied ? 'Copiado' : 'Copiar código'}
                </button>
                {typeof navigator.share === 'function' && (
                  <button type="button" className="alink" disabled={busy} onClick={() => shareCode(code)}>
                    Compartir
                  </button>
                )}
              </div>
            </div>
          )}
        </GroupedSection>
      )}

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
              title={inv.kind === 'code' ? 'Código' : `Enlace como ${inv.role === 'admin' ? 'administrador' : inv.role === 'minor' ? 'menor' : 'adulto'}`}
              subtitle={`Caduca el ${new Date(inv.expiresAt).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })}`}
              trailing={<button type="button" className="alink" disabled={busy} onClick={async () => { setError(''); const r = await api.revoke(HOUSEHOLD.id, inv.id); if (!r.ok) setError(r.error); load() }}>Anular</button>}
            />
          ))}
        </GroupedSection>
      )}

      <GroupedSection area="ajustes">
        <ListRow title={<span className="danger-text">Salir de {HOUSEHOLD.name}</span>} onClick={busy ? undefined : leave} />
      </GroupedSection>

      {error && !editing && !accepting && <p className="hint form-error" role="alert">{error}</p>}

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
            {([{ role: 'adult' as const, label: 'Adulto' }, { role: 'minor' as const, label: 'Menor' }, { role: 'admin' as const, label: 'Administra el hogar' }].map(({ role, label }) => (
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
            )))}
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

      <Sheet
        open={!!accepting}
        title={accepting?.name ?? ''}
        onCancel={() => { setAccepting(null); setError('') }}
        onConfirm={() => {
          if (!accepting) return
          setError('')
          setBusy(true)
          api.decide(HOUSEHOLD.id, accepting.id, true, acceptRole).then((dr) => {
            setBusy(false)
            if (!dr.ok) { setError(dr.error); return }
            setAccepting(null)
            load()
            void syncNow()
          })
        }}
        confirmLabel="Aceptar"
      >
        {accepting && (
          <>
            <p className="hint">Comprueba que conoces a esta persona antes de aceptarla.</p>
            <div style={{ display: 'grid', gap: 'var(--sp-2)', padding: 'var(--sp-4) 0' }}>
              {accepting.isMinor ? (
                <label className="rep-opt">
                  <input type="radio" name={`accept-${accepting.id}`} checked={acceptRole === 'minor'} onChange={() => setAcceptRole('minor')} readOnly />
                  Menor
                </label>
              ) : (
                <>
                  <label className="rep-opt">
                    <input type="radio" name={`accept-${accepting.id}`} checked={acceptRole === 'adult'} onChange={() => setAcceptRole('adult')} />
                    Adulto
                  </label>
                  <label className="rep-opt">
                    <input type="radio" name={`accept-${accepting.id}`} checked={acceptRole === 'minor'} onChange={() => setAcceptRole('minor')} />
                    Menor
                  </label>
                </>
              )}
            </div>
          </>
        )}
      </Sheet>
    </>
  )
}
