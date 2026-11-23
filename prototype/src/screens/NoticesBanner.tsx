import { useEffect } from 'react'
import type { Notice } from '../state/householdApi'
import { markNoticesRead, startNotices, useNotices } from '../state/notices'
import { Banner, TextButton } from '../ui'

const TEXT: Record<Notice['kind'], string> = {
  join_request: 'quiere entrar en tu hogar.', joined: 'ha entrado en tu hogar.',
  request_accepted: 'Ya formas parte de este hogar.', request_rejected: 'No han aceptado tu solicitud.',
}

/** El aviso sin leer más reciente; los demás se cuentan. */
export function NoticesBanner() {
  const unread = useNotices().filter((n) => !n.read)
  useEffect(() => { startNotices() }, [])
  const n = unread[0]
  if (!n) return null
  const asks = n.kind === 'join_request'
  return (
    <Banner tone="info" actions={<TextButton onClick={() => { void markNoticesRead(); if (asks) location.hash = 'ajustes/hogar' }}>{asks ? 'Ver solicitud' : 'Entendido'}</TextButton>}>
      {n.data.name && <strong>{n.data.name}{n.data.username && ` @${n.data.username}`} </strong>}
      {TEXT[n.kind]}{unread.length > 1 && ` Y ${unread.length - 1} más.`}
    </Banner>
  )
}
