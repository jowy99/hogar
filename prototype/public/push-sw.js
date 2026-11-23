// Avisos push sin contenido: el texto es genérico y la app pide los avisos con su sesión.
self.addEventListener('push', (e) => {
  e.waitUntil(self.registration.showNotification('Organizador del hogar', { body: 'Tienes un aviso en tu hogar.', icon: 'icons/icon-192.png', tag: 'aviso-hogar' }))
})
self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then((cs) => (cs.length ? cs[0].focus() : self.clients.openWindow('./#ajustes'))))
})
