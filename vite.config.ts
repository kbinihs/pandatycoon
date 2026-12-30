import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  oxc: { jsx: { runtime: 'automatic', importSource: 'preact' } },
  build: { target: 'es2022', chunkSizeWarningLimit: 900 },
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false, // src/main.tsx 에서 직접 등록한다(놀이 도중 새로고침되지 않게)
      includeAssets: ['icons/*.png'],
      manifest: {
        id: './',
        name: '판다 마을',
        short_name: '판다 마을',
        description: '판다 가족을 돌보고 함께 노는 마을',
        lang: 'ko',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'any',
        background_color: '#fdf8ea',
        theme_color: '#d9ead8',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: { globPatterns: ['**/*.{js,css,html,png,woff2,svg,webmanifest}'], clientsClaim: true, skipWaiting: true, cleanupOutdatedCaches: true },
    }),
  ],
});
