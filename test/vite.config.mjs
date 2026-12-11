// Testy buduje Vite, bo rozumie importy bez rozszerzeń tak jak aplikacja i działa
// na każdej wersji Node, którą obsługuje build (bez dodatkowych zależności).
import { readdirSync } from 'node:fs'
import { defineConfig } from 'vite'

export default defineConfig({
  logLevel: 'warn',
  build: {
    ssr: true,
    outDir: 'dist-test',
    sourcemap: true,
    copyPublicDir: false,
    rolldownOptions: {
      input: readdirSync('test')
        .filter((file) => file.endsWith('.test.ts'))
        .map((file) => `test/${file}`),
      output: { entryFileNames: '[name].mjs' },
    },
  },
})
