import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

/**
 * Memakai skrip biasa, bukan module. Server Python di Windows kadang mengirim .js sebagai text/plain,
 * dan browser menolak module seperti itu sampai halamannya kosong. Bonusnya, index.html bisa dibuka langsung.
 */
const skripBiasa = (): Plugin => ({
  name: 'skrip-biasa',
  enforce: 'post',
  apply: 'build',
  transformIndexHtml: { order: 'post', handler: (html) => html.replace(/<script type="module" crossorigin/g, '<script defer').replace(/<link rel="stylesheet" crossorigin/g, '<link rel="stylesheet"') },
});

export default defineConfig({
  // Alamat relatif, jadi hasil build bisa ditaruh di subfolder mana pun.
  base: './',
  plugins: [
    preact(),
    skripBiasa(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false,
      includeAssets: ['ikon.svg'],
      // Tanpa dua baris ini versi baru baru terpakai setelah semua jendela Allocata ditutup, karena pendaftarannya dibuat sendiri di main.tsx.
      workbox: { skipWaiting: true, clientsClaim: true, globPatterns: ['**/*.{js,css,html,svg,png,woff2}'] },
      manifest: {
        id: './',
        name: 'Allocata',
        short_name: 'Allocata',
        description: 'Buku keuangan pribadi',
        lang: 'id',
        start_url: './',
        scope: './',
        display: 'standalone',
        background_color: '#0e081c',
        theme_color: '#0e081c',
        icons: [
          { src: 'ikon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'ikon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'ikon-penuh-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  // Aplikasi siap pakai ditaruh di samping kodenya, supaya alamatnya cukup /allocata/.
  build: { outDir: '../allocata', emptyOutDir: true, rolldownOptions: { output: { format: 'iife' } } },
  test: { include: ['uji/**/*.test.ts'], env: { TZ: 'Asia/Jakarta' } },
});
