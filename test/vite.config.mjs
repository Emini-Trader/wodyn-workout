// Testy buduje Vite, bo rozumie importy bez rozszerzeń tak jak aplikacja i działa
// na każdej wersji Node, którą obsługuje build (bez dodatkowych zależności).
// test/*.test.ts działa z planem picp, a test/fit/*.test.ts (--mode fit) z planem fit.
import { readdirSync } from 'node:fs'
import { defineConfig } from 'vite'
import { workoutPlan } from '../vite-plan.ts'

export default defineConfig(({ mode }) => {
  const dir = mode === 'fit' ? 'test/fit' : 'test'
  return {
    logLevel: 'warn',
    plugins: [workoutPlan(mode === 'fit' ? 'fit' : 'picp')],
    build: {
      ssr: true,
      outDir: mode === 'fit' ? 'dist-test/fit' : 'dist-test',
      sourcemap: true,
      copyPublicDir: false,
      rolldownOptions: {
        input: readdirSync(dir)
          .filter((file) => file.endsWith('.test.ts'))
          .map((file) => `${dir}/${file}`),
        output: { entryFileNames: '[name].mjs' },
      },
    },
  }
})
