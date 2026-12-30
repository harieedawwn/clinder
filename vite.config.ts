/// <reference types="vitest/config" />
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import { defineConfig, type Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

const PLAYER = fileURLToPath(new URL('dist-player/player.html', import.meta.url))

/** Ships the standalone player template (built first by `npm run build`) as /player.html. */
function playerTemplate(): Plugin {
  return {
    name: 'clinder-player-template',
    apply: 'build',
    generateBundle() {
      if (existsSync(PLAYER)) this.emitFile({ type: 'asset', fileName: 'player.html', source: readFileSync(PLAYER) })
      else this.warn('dist-player/player.html missing: run the player build first')
    },
  }
}

// App is served from https://harieedawwn.github.io/clinder/ — routing is hash-based (see docs/ARCH.md).
export default defineConfig({
  base: '/clinder/',
  plugins: [
    svelte(),
    playerTemplate(),
    VitePWA({
      // Prompt mode: a new version waits until the user taps "Tải lại", so a quiz is never reloaded mid-question.
      registerType: 'prompt',
      manifest: false,
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff2,svg,png,webp,md,txt,json,webmanifest}'],
        // the game (3D engine, sounds) is only for those who open it: kept from its first use on, see runtimeCaching
        globIgnores: ['**/node_modules/**', '**/DigRun-*'],
        runtimeCaching: [{
          urlPattern: /\/clinder\/(assets\/DigRun-[^/]+|sfx\/[^/]+\.mp3)$/,
          handler: 'CacheFirst',
          options: { cacheName: 'xep-khoi', expiration: { maxEntries: 24 }, cacheableResponse: { statuses: [200] } },
        }],
        navigateFallback: 'index.html',
        navigateFallbackDenylist: [/player\.html$/],
      },
    }),
  ],
  build: { target: 'es2020', cssMinify: true },
  test: { include: ['src/**/*.test.ts'], environment: 'node' },
})
