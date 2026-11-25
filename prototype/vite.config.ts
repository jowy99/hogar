import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vite'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { Plugin } from 'vite'
import { execSync } from 'node:child_process'

const pkg = JSON.parse(readFileSync(resolve(import.meta.dirname, 'package.json'), 'utf-8'))
// Ruta donde se publica la app. Por defecto la raíz; para una subcarpeta: APP_BASE=/hogar/ npm run build
const BASE = process.env.APP_BASE ?? '/'

const git = (args: string) => { try { return execSync(`git ${args}`, { cwd: import.meta.dirname, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() } catch { return '' } }
/** Versión, compilación (número de commit) y fecha. En desarrollo se calcula en cada recarga. */
const appVersion = (): Plugin => {
  let serve = false
  return {
    name: 'app-version',
    configResolved(c) { serve = c.command === 'serve' },
    transformIndexHtml: () => [{ tag: 'meta', injectTo: 'head', attrs: { name: 'app-version', content: [pkg.version, git('rev-list --count HEAD') || '0', (serve && git('log -1 --format=%cI')) || new Date().toISOString()].join('|') } }],
  }
}

export default defineConfig({
  base: BASE,
  // La lógica compartida con el servidor vive en ../contracts/lib (p. ej. rutinas y relevos).
  server: { fs: { allow: [resolve(import.meta.dirname, '..')] } },
  plugins: [
    appVersion(),
    react(),
    VitePWA({
      registerType: 'prompt',
      strategies: 'generateSW',
      manifest: {
        name: 'Organizador del hogar',
        short_name: 'Hogar',
        description: 'Organiza tu hogar: tareas, menú, compra y recetas.',
        lang: 'es',
        display: 'standalone',
        start_url: BASE,
        scope: BASE,
        background_color: '#EAF4F6',
        theme_color: '#EAF4F6',
        icons: [
          {
            src: 'icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: 'icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: 'icons/icon-512-maskable.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        importScripts: ['push-sw.js'],
        navigateFallback: `${BASE}index.html`,
        globPatterns: ['**/*.{js,css,html,svg,png,ico,xml,woff2}'],
      },
    }),
  ],
})
