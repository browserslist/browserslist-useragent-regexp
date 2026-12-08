/**
 * The playground's engine, loaded after the page has painted: it holds the library, browserslist
 * and its data.
 */
import type * as Playground from './playground.ts'

export type Engine = typeof Playground

let engine: Engine | null = null

/**
 * Loads the engine.
 * @returns The engine.
 */
export async function loadEngine() {
  engine = await import('./playground.ts')

  return engine
}

/**
 * Whether the engine has loaded.
 * @returns Whether it has.
 */
export function isEngineLoaded() {
  return engine !== null
}

/**
 * The engine, which the views use once it has loaded.
 * @returns The engine.
 */
export function getEngine() {
  if (!engine) {
    throw new Error('The engine has not loaded yet')
  }

  return engine
}
