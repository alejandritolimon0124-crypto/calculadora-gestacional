import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig(({ mode }) => {
  const base = mode === 'subpath' ? '/calculadora/' : '/'
  return {
  base,
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon-192-v3.png', 'icon-512-v3.png', 'apple-touch-icon-v3.png'],
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,jpg,webmanifest}'],
        globIgnores: ['dietas/**'],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        navigateFallback: null,
        runtimeCaching: [{
          urlPattern: ({ request }) => request.mode === 'navigate',
          handler: 'NetworkFirst',
          options: {
            cacheName: 'calculadora-pages',
            networkTimeoutSeconds: 3,
            cacheableResponse: { statuses: [0, 200] },
            precacheFallback: { fallbackURL: `${base}index.html` }
          }
        }]
      },
      manifest: {
        name: 'Mi embarazo · Dr. Alex Mercado',
        short_name: 'Mi embarazo',
        description: 'Semanas de embarazo, citas, síntomas, contracciones y dietas',
        theme_color: '#fbf8f4',
        background_color: '#fbf8f4',
        display: 'standalone',
        lang: 'es',
        start_url: base,
        scope: base,
        icons: [
          {
            src: `${base}icon-192-v3.png`,
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: `${base}icon-512-v3.png`,
            sizes: '512x512',
            type: 'image/png'
          },
          {
            src: `${base}icon-512-maskeable-v3.png`,
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable'
          }
        ]
      }
    })
  ]
  }
})
