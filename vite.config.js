import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [
    react(),
    // PWA: a loja pode ser instalada como app e abre mesmo sem internet.
    // O service worker (sw.js, gerado no build) guarda os arquivos da loja no navegador.
    // Os dados (peças, pedidos, carrinho) já ficam no IndexedDB, então funcionam offline.
    VitePWA({
      registerType: 'autoUpdate', // versão nova da loja é instalada sozinha
      includeAssets: ['favicon.svg', 'favicon.ico', 'apple-touch-icon-180x180.png'],
      manifest: {
        name: 'BR Peças | Auto peças',
        short_name: 'BR Peças',
        description: 'Loja de auto peças com compatibilidade confirmada pelo chassi.',
        lang: 'pt-BR',
        theme_color: '#0a2540', // o azul-marinho da loja (barra do celular)
        background_color: '#ffffff', // cor da tela de abertura do app
        display: 'standalone',
        start_url: '/',
        icons: [
          // Gerados a partir do public/icone.svg (veja o README)
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          // "maskable": o Android pode recortar em círculo sem cortar a engrenagem
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // O que vai para o cache já na instalação. Sem o svg, o png e o jpg, os banners
        // do carrossel (e a capa do vídeo) e os ícones ficariam quebrados sem internet.
        // O mp4 fica de fora (4 MB): sem internet, o banner do vídeo mostra só a capa.
        globPatterns: ['**/*.{js,css,html,svg,png,jpg,ico,webmanifest}'],
        // Qualquer endereço da loja (ex.: /pecas/5) abre o index.html do cache,
        // e o React Router mostra a página certa
        navigateFallback: 'index.html',
        // Os ícones da aba são pedidos como /favicon.svg?v=3 (veja o index.html).
        // Sem esta linha, o "?v=3" faria o service worker não achar o ícone guardado
        // e a aba ficaria sem ícone quando não houver internet.
        ignoreURLParametersMatching: [/^utm_/, /^fbclid$/, /^v$/],
        runtimeCaching: [
          {
            // Fotos de outro site (placehold.co), das versões antigas da loja. Hoje as fotos
            // das peças ficam em public/fotos e já entram no cache pelo globPatterns acima;
            // esta regra fica para alguma peça que ainda aponte para lá.
            // Cada foto vista com internet fica guardada e aparece depois, mesmo offline.
            // "CacheFirst": usa a cópia guardada primeiro (a foto não muda).
            urlPattern: ({ url }) => url.origin === 'https://placehold.co',
            handler: 'CacheFirst',
            options: {
              cacheName: 'fotos-das-pecas',
              expiration: { maxEntries: 100, maxAgeSeconds: 30 * 24 * 60 * 60 }, // 30 dias
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
})
