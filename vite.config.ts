import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig(({ command }) => ({
  // Shown in the profile sheet, and used to tell whether a refresh brought a newer version
  define: { __VERSION__: JSON.stringify(command === 'build' ? new Date().toISOString() : 'dev') },
  plugins: [
    react(),
    VitePWA({
      // "prompt": a new version waits until the user taps Update, so nothing they are typing is lost.
      registerType: 'prompt',
      includeAssets: ['icon.svg', 'icon-180.png'],
      // Fonts and the 3D bodies are saved too, so the app looks the same offline
      // push.js shows the Saturday reminder
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff2,bin}'],
        importScripts: ['push.js'],
        // The theme maker's letters and its one painting are only saved once they are used
        globIgnores: ['fonts/**'],
        runtimeCaching: [{ urlPattern: /\/(fonts\/[\w-]+\.woff2|starry-night\.webp)$/, handler: 'CacheFirst', options: { cacheName: 'looks' } }],
      },
      manifest: {
        id: '/',
        name: 'Lin',
        short_name: 'Lin',
        description: 'Track calories, weight and workouts.',
        start_url: '/',
        display: 'standalone',
        background_color: '#000000',
        theme_color: '#000000',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: { include: ['src/**/*.test.ts'], css: { include: [/src\/index\.css/] } }, // colors.test.ts reads that file
}))
