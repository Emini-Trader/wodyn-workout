// Źródła importują moduły bez rozszerzeń (moduleResolution: "bundler"), a Node wymaga rozszerzenia.
// Typy usuwa sam Node, więc testy nie potrzebują dodatkowych zależności.
import { registerHooks } from 'node:module'

registerHooks({
  resolve(specifier, context, nextResolve) {
    try {
      return nextResolve(specifier, context)
    } catch (error) {
      if (error.code !== 'ERR_MODULE_NOT_FOUND' || !specifier.startsWith('.')) throw error
      return nextResolve(`${specifier}.ts`, context)
    }
  },
})
