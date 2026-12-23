import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  // Relative URLs, so the app works from any GitHub Pages path.
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['apple-touch-icon.png'],
      manifest: {
        name: 'Conference Contacts',
        short_name: 'Contacts',
        description: 'People you meet at conferences, and what to remember about them.',
        display: 'standalone',
        start_url: './',
        scope: './',
        background_color: '#f3f6f4',
        theme_color: '#17493f',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        clientsClaim: true,
        globPatterns: ['**/*.{js,css,html,png,svg,woff2}'],
        // The card reader is large, so only the files this device uses are kept.
        globIgnores: ['ocr/tesseract-core-*'],
        runtimeCaching: [
          {
            urlPattern: ({ url, sameOrigin }) => sameOrigin && url.pathname.includes('/ocr/'),
            handler: 'CacheFirst',
            options: { cacheName: 'card-reader', matchOptions: { ignoreVary: true } },
          },
        ],
      },
    }),
  ],
})
