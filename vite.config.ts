import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { resolvePlanId } from './src/plans/ids.ts'
import { workoutPlan } from './vite-plan.ts'

export default defineConfig(({ mode }) => ({
  plugins: [react(), workoutPlan(resolvePlanId(loadEnv(mode, process.cwd(), 'VITE_').VITE_WORKOUT_PLAN))],
}))
