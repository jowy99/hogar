import { useEffect, useRef } from 'react'
import { clearActiveHousehold } from '../state/household'
import { LargeTitleHeader, TextButton } from '../ui'
import './LockedScreen.css'

const COPY = {
  expired: {
    title: 'Conéctate para ver el hogar',
    body: 'Este dispositivo lleva más de 30 días sin comprobar tu acceso. Tus cambios sin enviar siguen guardados y se enviarán al conectarte.',
  },
  revoked: {
    title: 'Ya no tienes acceso a este hogar',
    body: 'Alguien que administra el hogar te ha quitado el acceso. Hemos borrado su contenido de este dispositivo.',
  },
} as const

/** Sustituye el contenido cuando la copia local ha caducado (Q-16) o el acceso se ha retirado (P-08). */
export function LockedScreen({ reason, online, onRetry }: { reason: keyof typeof COPY; online: boolean; onRetry: () => void }) {
  const ref = useRef<HTMLElement>(null)
  // El contenido cambia de golpe: se lleva el foco al aviso para que se anuncie.
  useEffect(() => { ref.current?.focus({ preventScroll: true }) }, [reason])
  const copy = COPY[reason]
  return (
    <section ref={ref} tabIndex={-1} className="locked" aria-label={copy.title}>
      <LargeTitleHeader title={copy.title} />
      <p className="hint locked-body">{copy.body}</p>
      {reason === 'expired' && (
        <div className="locked-actions">
          {online
            ? <TextButton onClick={onRetry}>Comprobar ahora</TextButton>
            : <p className="hint" role="status">Sin conexión. Lo intentaremos en cuanto vuelva la red.</p>}
        </div>
      )}
      {reason === 'revoked' && (
        <div className="locked-actions">
          <TextButton onClick={() => { clearActiveHousehold(); location.reload() }}>Crear o unirme a otro hogar</TextButton>
        </div>
      )}
    </section>
  )
}
