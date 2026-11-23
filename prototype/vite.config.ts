import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vite'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const pkg = JSON.parse(readFileSync(resolve(import.meta.dirname, 'package.json'), 'utf-8'))
// Ruta donde se publica la app. Por defecto la raíz; para una subcarpeta: APP_BASE=/hogar/ npm run build
const BASE = process.env.APP_BASE ?? '/'
const BUILD_TIME = new Date().toISOString().slice(0, 19).replace('T', ' ')

export default defineConfig({
  base: BASE,
  // La lógica compartida con el servidor vive en ../contracts/lib (p. ej. rutinas y relevos).
  server: { fs: { allow: [resolve(import.meta.dirname, '..')] } },
  plugins: [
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
  define: {
    __APP_VERSION__: JSON.stringify(`${pkg.version} (${BUILD_TIME})`),
  },
})
