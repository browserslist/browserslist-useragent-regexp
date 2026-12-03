import type {
  Options,
  Query
} from 'browserslist'
import browserslist from 'browserslist'
import type { BrowserslistRequest } from './types.js'

type BrowserQuery = Query & {
  browser?: string
}

/**
 * More versions than any browser has, so `last ALL_VERSIONS <browser> versions` selects all of them.
 */
const ALL_VERSIONS = 10000

/**
 * Get browser family from browser string.
 * @param browser - Browser string with family and version.
 * @returns Browser family.
 */
function getBrowserFamily(browser: string) {
  return browser.slice(0, browser.indexOf(' '))
}

/**
 * Request browsers which the query talks about, in the versions it doesn't select.
 * The query talks about a browser when it names it, selects any of its versions, or excludes them with `not`.
 * @param queries - Browserslist queries, the project config when omitted.
 * @param options - Browserslist options.
 * @returns Browsers strings with family and version.
 */
export function getUnsupportedBrowsersList(
  queries: BrowserslistRequest['browsers'],
  options: Options
) {
  const parsedQueries: BrowserQuery[] = browserslist.parse(queries, options)
  const selected = new Set<string>()
  const browserNames = new Set<string>()
  const unsupported: string[] = []
  let includingQuery = ''
  let hasExcludingQueries = false
  let allVersionsQuery = ''

  for (let i = 0; i < parsedQueries.length; i++) {
    const query = parsedQueries[i]

    // `defaults` hides its own `not dead`, so it is expanded in place to see the browsers it excludes
    if (query.type === 'defaults' && !query.not && query.compose === 'or') {
      parsedQueries.splice(i--, 1, ...browserslist.parse(browserslist.defaults, options))
      continue
    }

    if (query.browser) {
      browserNames.add(query.browser)
    }

    if (query.not) {
      hasExcludingQueries = true
    } else if (includingQuery) {
      includingQuery += `${query.compose === 'and' ? ' and ' : ', '}${query.query}`
    } else {
      includingQuery = query.query
    }
  }

  for (const browser of browserslist(queries, options)) {
    selected.add(browser)
    browserNames.add(getBrowserFamily(browser))
  }

  // Browsers which `not` queries exclude are the ones the query selects without them
  if (hasExcludingQueries) {
    for (const browser of browserslist(includingQuery, options)) {
      browserNames.add(getBrowserFamily(browser))
    }
  }

  // Browserslist itself lists all the versions, so aliases and options like `mobileToDesktop` apply to them
  for (const browserName of browserNames) {
    allVersionsQuery += `${allVersionsQuery ? ', ' : ''}last ${ALL_VERSIONS} ${browserName} versions`
  }

  for (const browser of browserslist(allVersionsQuery, options)) {
    if (!selected.has(browser)) {
      unsupported.push(browser)
    }
  }

  return unsupported
}
