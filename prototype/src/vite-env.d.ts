/// <reference types="vite-plugin-pwa/client" />

declare const __APP_VERSION__: string

interface ImportMetaEnv {
  /** URL del servidor de sincronización. Sin ella, la app usa el servidor simulado en memoria. */
  readonly VITE_SYNC_URL?: string
  /** Cuenta ficticia para la cabecera x-test-account (DEC-06 pendiente). Por defecto, Ana. */
  readonly VITE_TEST_ACCOUNT?: string
}
