/**
 * The docs' computed examples, compiled at build time by the library itself.
 */
import { inspect } from 'node:util'
import {
  getUserAgentRegex,
  getUserAgentRegexes
} from 'browserslist-useragent-regexp'

/**
 * The supportedBrowsers.js that “How to get started” writes, compiled for its .browserslistrc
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
