/**
 * The docs' computed examples, compiled at build time by the library itself.
 */
import { inspect } from 'node:util'
import {
  getUserAgentRegex,
  getUserAgentRegexes
} from 'browserslist-useragent-regexp'

// The package.json script that writes a regex to a module, per system, as their shells quote
// differently. MDX would take the indentation out of JSON written in the docs
function getScripts(name: string, flag: string) {
  const command = `browserslist-useragent-regexp ${flag}`
  const getPackageJson = (script: string) => JSON.stringify({
    scripts: {
      [name]: `${script} > ${name}.js`
    }
  }, null, 2)

  return {
    'macOS, Linux': getPackageJson(`echo "export default $(${command});"`),
    Windows: getPackageJson(`(echo export default && ${command})`)
  }
}

/**
 * The script of “Get started”, and that of “Unsupported browsers”.
 */
export const supportedBrowsersScripts = getScripts('supported-browsers', '--allowHigherVersions')
export const unsupportedBrowsersScripts = getScripts('unsupported-browsers', '--unsupported')

/**
 * The supported-browsers.js that “Get started” writes, compiled for its .browserslistrc
 * with --allowHigherVersions.
 */
export const supportedBrowsersModule = `export default ${String(getUserAgentRegex({
  browsers: ['last 2 versions', 'not dead'],
  allowHigherVersions: true
}))};`

// What the getUserAgentRegexes example logs, as comments
const regexesLog = getUserAgentRegexes({
  browsers: 'last 2 chrome versions'
})
  .map(({ family, requestVersions, regex }) => `// ${family} ${inspect(requestVersions)} ${String(regex)}`)
  .join('\n')

/**
 * The getUserAgentRegexes example, with what it logs. MDX would take the indentation out of a
 * template literal written in the docs.
 */
export const regexesExample = `const regexes = getUserAgentRegexes({
  browsers: 'last 2 chrome versions'
})

for (const { family, requestVersions, regex } of regexes) {
  console.log(family, requestVersions, regex)
}
${regexesLog}`

/**
 * User agents the docs talk about.
 */
export { GOOGLEBOT_USER_AGENT } from '../lib/playground.ts'
export const BINGBOT_USER_AGENT = 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm) Chrome/116.0.1938.76 Safari/537.36'
export const WEBVIEW_USER_AGENT = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko)'
