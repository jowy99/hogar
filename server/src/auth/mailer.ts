/* ── Interfaces ─────────────────────────────────────────────────────── */

export interface Mail {
  to: string;
  subject: string;
  text: string;
}

export interface Mailer {
  send(mail: Mail): Promise<void>;
}

/* ── Memory mailer (dev / test) ────────────────────────────────────── */

export function createMemoryMailer(): Mailer & { sent: Mail[] } {
  const sent: Mail[] = [];
  return {
    sent,
    async send(mail: Mail): Promise<void> {
      sent.push(mail);
      if (process.env.LOG_MAIL === '1') {
        console.log('[mail]', mail.to, mail.subject, mail.text);
      }
    },
  };
}

/* ── Resend mailer (producción) ────────────────────────────────────── */

export function createResendMailer(opts: { apiKey: string; from: string }): Mailer {
  return {
    async send(mail: Mail): Promise<void> {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${opts.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: opts.from,
          to: [mail.to],
          subject: mail.subject,
          text: mail.text,
        }),
      });
      if (!res.ok) {
        throw new Error('Resend error');
      }
    },
  };
}

/* ── Factory ───────────────────────────────────────────────────────── */

export function mailerFromEnv(env: NodeJS.ProcessEnv): Mailer {
  if (env.RESEND_API_KEY && env.MAIL_FROM) {
    return createResendMailer({ apiKey: env.RESEND_API_KEY, from: env.MAIL_FROM });
  }
  return createMemoryMailer();
}
