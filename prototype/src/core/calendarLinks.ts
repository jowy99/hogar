/** Direcciones para suscribirse al calendario de casa (CON-09). `base` es el origen del servidor. */
export interface CalendarLinks { https: string; apple: string; google: string }
export function calendarLinks(base: string, path: string): CalendarLinks {
  const https = new URL(path, base).toString()
  const webcal = https.replace(/^https?:/, 'webcal:')
  return { https, apple: webcal, google: `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcal)}` }
}
/** Google y Apple solo pueden leer una dirección pública con HTTPS. */
export const reachable = (https: string): boolean => {
  const u = new URL(https)
  return u.protocol === 'https:' && !['localhost', '127.0.0.1', '[::1]'].includes(u.hostname)
}
