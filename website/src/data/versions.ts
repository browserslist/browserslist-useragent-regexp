/**
 * The versions the playground names: the library's, and those of browserslist and its data that
 * compile the queries in the browser.
 */
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import libraryPackage from '../../../package.json'

const require = createRequire(import.meta.url)

function readVersion(path: string) {
  return (JSON.parse(readFileSync(path, 'utf8')) as { version: string }).version
}

const browserslistPath = require.resolve('browserslist/package.json')
const caniusePath = createRequire(browserslistPath).resolve('caniuse-lite/package.json')

export const versions = {
  library: libraryPackage.version,
  browserslist: readVersion(browserslistPath),
  caniuse: readVersion(caniusePath)
}
