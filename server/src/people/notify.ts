/** Aviso en la app, por correo y por push. Un fallo de correo o push nunca rompe la acción que lo provoca. */
import type { Mailer } from '../auth/mailer.ts'
import { findAccountById } from '../auth/store.ts'
import type { Pusher } from './push.ts'
import { addNotice, adminsOf, pushEndpoints, type Db, type NoticeKind } from './store.ts'

export interface NotifierDeps { db: Db; mailer?: Mailer; pusher?: Pusher; appUrl: string }

/** Una línea sin saltos: el nombre lo escribe el usuario y va dentro de un correo. */
const line = (v: unknown) => String(v ?? '').replace(/[\r\n\t]+/g, ' ').slice(0, 80)

export function createNotifier({ db, mailer, pusher, appUrl }: NotifierDeps) {
  async function push(accountIds: string[]) {
    if (!pusher) return
    for (const endpoint of await pushEndpoints(db, accountIds)) {
      if (!(await pusher.send(endpoint))) await db.query('DELETE FROM push_subscriptions WHERE endpoint = $1', [endpoint])
    }
  }
  const background = (work: Promise<unknown>) => { work.catch((e) => console.error('[aviso]', e instanceof Error ? e.message : e)) }
  const mail = async (to: string, subject: string, text: string) => { await mailer?.send({ to, subject, text: `${text}\n\n${appUrl}` }) }

  return {
    async admins(householdId: string, kind: 'join_request' | 'joined', data: { name: string; username: string | null; requestId?: string }) {
      const admins = await adminsOf(db, householdId)
      for (const a of admins) await addNotice(db, a.id, householdId, kind, data)
      const who = `${line(data.name)}${data.username ? ` (@${line(data.username)})` : ''}`
      const [subject, text] = kind === 'join_request'
        ? ['Alguien quiere entrar en tu hogar', `${who} ha pedido entrar en tu hogar con un código. Abre la app para aceptar o rechazar la solicitud.`]
        : ['Alguien ha entrado en tu hogar', `${who} ha entrado en tu hogar con un enlace de invitación. Si no lo esperabas, puedes quitarle el acceso desde Ajustes.`]
      background(Promise.allSettled(admins.flatMap((a) => (a.email ? [mail(a.email, subject, text)] : []))))
      background(push(admins.map((a) => a.id)))
    },
    async one(accountId: string, householdId: string, kind: 'request_accepted' | 'request_rejected') {
      await addNotice(db, accountId, householdId, kind satisfies NoticeKind, {})
      const account = await findAccountById(db, accountId)
      const [subject, text] = kind === 'request_accepted'
        ? ['Ya formas parte del hogar', 'Han aceptado tu solicitud. Abre la app para entrar.']
        : ['Tu solicitud no se ha aceptado', 'Quien administra el hogar no ha aceptado tu solicitud.']
      if (account?.emailVerified) background(mail(account.email, subject, text))
      background(push([accountId]))
    },
  }
}
