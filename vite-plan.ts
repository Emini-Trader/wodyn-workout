// Wybór planu treningowego przy budowaniu. Alias #active-plan wskazuje katalog jednego planu,
// więc drugi plan w ogóle nie trafia do bundla.
import { cpSync, existsSync, readFileSync } from 'node:fs'
import { extname, resolve } from 'node:path'
import type { Plugin } from 'vite'
import type { PlanId } from './src/plans/ids.ts'
import type { WorkoutPlan } from './src/plans/types.ts'
import { plan as fit } from './src/plans/fit/index.ts'
import { plan as picp } from './src/plans/picp/index.ts'

const PLANS: Record<PlanId, WorkoutPlan> = { picp, fit }
const TYPES: Record<string, string> = { '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp' }

export function workoutPlan(id: PlanId): Plugin {
  const { app } = PLANS[id]
  // public/ to zasoby wspólne i dotychczasowe zasoby picp; public-<id>/ (jeśli istnieje) nadpisuje manifest i ikony
  const overrides = resolve(`public-${id}`)
  let outDir = ''
  let copyAssets = false
  return {
    name: 'workout-plan',
    config: () => ({ resolve: { alias: { '#active-plan': resolve('src/plans', id) } } }),
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir)
      copyAssets = config.build.copyPublicDir && existsSync(overrides)
    },
    transformIndexHtml: {
      order: 'pre',
      handler: (html) =>
        html
          .replaceAll('%APP_TITLE%', app.title)
          .replaceAll('%APP_SHORT_NAME%', app.shortName)
          .replaceAll('%APP_DESCRIPTION%', app.description),
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const path = (req.url ?? '').split('?')[0]
        const type = TYPES[extname(path)]
        const file = resolve(overrides, `.${path}`)
        if (!type || !file.startsWith(overrides) || !existsSync(file)) return next()
        res.setHeader('content-type', type)
        res.end(readFileSync(file))
      })
    },
    writeBundle() {
      if (copyAssets) cpSync(overrides, outDir, { recursive: true })
    },
  }
}
