import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vite'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const pkg = JSON.parse(readFileSync(resolve(__dirname, 'package.json'), 'utf-8'))
const BUILD_TIME = new Date().toISOString().slice(0, 19).replace('T', ' ')

export default defineConfig({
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
        start_url: '/',
        background_color: '#F2F2F7',
        theme_color: '#F2F2F7',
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
        navigateFallback: '/index.html',
        globPatterns: ['**/*.{js,css,html,svg,png,ico,xml}'],
      },
    }),
  ],
  define: {
    __APP_VERSION__: JSON.stringify(`${pkg.version} (${BUILD_TIME})`),
  },
})
