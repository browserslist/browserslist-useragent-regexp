/**
 * The versions the playground names: the library's, and those of browserslist and its data that
 * compile the queries in the browser.
 */
import browserslistPackage from 'browserslist/package.json'
import caniusePackage from 'caniuse-lite/package.json'
import libraryPackage from '../../../package.json'

export const versions = {
  library: libraryPackage.version,
  browserslist: browserslistPackage.version,
  caniuse: caniusePackage.version
}
