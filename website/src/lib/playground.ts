/**
 * The playground's engine: compiles a Browserslist query in the browser with the library. The
 * page loads it after it has painted (engine.ts), as it holds the library, browserslist and its
 * data.
 */
import browserslist from 'browserslist'
import {
  compileRegex,
  compileRegexes,
  defaultOptions,
  getPreUserAgentRegexes
} from 'browserslist-useragent-regexp'
import {
  type OptionKey,
  type Options,
  OPTIONS
} from './options.ts'

export { browserslist }
export { findParts } from './parts.ts'

export const PACKAGE_NAME = 'browserslist-useragent-regexp'

/**
 * Googlebot's user agent, a sample of the user agent check, which the docs put in too.
 */
export const GOOGLEBOT_USER_AGENT = 'Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)'

/**
 * Sample user agents for the user agent check, real strings of each browser.
 */
export const SAMPLE_USER_AGENTS = [
  {
    id: 'chrome',
    name: 'Chrome 157 on Windows',
    ua: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36'
  },
  {
    id: 'ios',
    name: 'Safari 18.6 on iPhone',
    ua: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.6 Mobile/15E148 Safari/604.1'
  },
  {
    id: 'firefox-esr',
    name: 'Firefox 140 on Linux',
    ua: 'Mozilla/5.0 (X11; Linux x86_64; rv:140.0) Gecko/20100101 Firefox/140.0'
  },
  {
    id: 'samsung',
    name: 'Samsung Internet 28',
    ua: 'Mozilla/5.0 (Linux; Android 14; SAMSUNG SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/28.0 Chrome/130.0.0.0 Mobile Safari/537.36'
  },
  {
    id: 'chrome-old',
    name: 'Chrome 109 on Windows 7',
    ua: 'Mozilla/5.0 (Windows NT 6.1; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/109.0.0.0 Safari/537.36'
  },
  {
    id: 'ie11',
    name: 'Internet Explorer 11',
    ua: 'Mozilla/5.0 (Windows NT 10.0; WOW64; Trident/7.0; rv:11.0) like Gecko'
  },
  {
    id: 'googlebot',
    name: 'Googlebot',
    ua: GOOGLEBOT_USER_AGENT
  }
]

function quoteShell(query: string) {
  return `"${query.replace(/(["\\$`])/g, '\\$1')}"`
}

/**
 * The CLI command that prints the same regex. The CLI only turns options on, so ignorePatch,
 * which is on by default, can't be turned off there.
 * @param query - The query.
 * @param options - The options.
 * @returns The command, and the options it can't express.
 */
export function getCliCommand(query: string, options: Options) {
  const flags: string[] = []
  const missing: OptionKey[] = []

  for (const option of OPTIONS) {
    const value = Boolean(options[option.key])

    if (value !== option.default) {
      if (value) {
        flags.push(option.flag)
      } else {
        missing.push(option.key)
      }
    }
  }

  return {
    command: [
      'npx',
      PACKAGE_NAME,
      quoteShell(query.trim()),
      ...flags
    ].join(' '),
    missing
  }
}

/**
 * The JS API call that returns the same regex.
 * @param query - The query.
 * @param options - The options.
 * @returns The call, with its import.
 */
export function getApiCall(query: string, options: Options) {
  const lines = [`browsers: ${JSON.stringify(query.trim()).replace(/^"|"$/g, '\'')}`]

  for (const option of OPTIONS) {
    const value = Boolean(options[option.key])

    if (value !== option.default) {
      lines.push(`${option.key}: ${value}`)
    }
  }

  return `import { getUserAgentRegex } from '${PACKAGE_NAME}'\n\nconst supportedBrowsers = getUserAgentRegex({\n  ${lines.join(',\n  ')}\n})`
}

export interface CompileResult {
  ok: true
  regex: RegExp
  source: string
  literal: string
  length: number
  families: {
    family: string
    regexes: string[]
  }[]
  ms: number
  cli: ReturnType<typeof getCliCommand>
  api: string
  module: string
}

export interface CompileFailure {
  ok: false
  kind: 'empty' | 'invalid' | 'browser-only'
  message: string
}

/**
 * Compiles a Browserslist query in the browser.
 * @param query - The query, such as `defaults`.
 * @param options - The options.
 * @returns The regex in every format, or why there is none. Region and `supports` queries need
 * data the browser build of browserslist doesn't load: their kind is `browser-only`.
 */
export function compile(query: string, options: Options = {}): CompileResult | CompileFailure {
  const browsers = query.trim()

  if (!browsers) {
    return {
      ok: false,
      kind: 'empty',
      message: 'Enter a Browserslist query.'
    }
  }

  const finalOptions = {
    ...defaultOptions,
    ...options,
    browsers
  }
  const start = performance.now()

  try {
    const regexes = compileRegexes(getPreUserAgentRegexes(finalOptions))
    const regex = compileRegex(getPreUserAgentRegexes(finalOptions))
    const ms = performance.now() - start
    const byFamily = new Map<string, string[]>()

    for (const { family, regex: familyRegex } of regexes) {
      const familyRegexes = byFamily.get(family) ?? []

      familyRegexes.push(familyRegex.source)
      byFamily.set(family, familyRegexes)
    }

    const { source } = regex

    return {
      ok: true,
      regex,
      source,
      literal: `/${source}/`,
      length: source.length,
      families: Array.from(byFamily, ([family, familyRegexes]) => ({
        family,
        regexes: familyRegexes
      })),
      ms,
      cli: getCliCommand(browsers, options),
      api: getApiCall(browsers, options),
      module: `export default /${source}/;`
    }
  } catch (error) {
    const message = String(error instanceof Error ? error.message : error)
    const browserOnly = message.includes('client-side build')

    return {
      ok: false,
      kind: browserOnly ? 'browser-only' : 'invalid',
      message
    }
  }
}

/**
 * A short name of the browser in a user agent, for display only.
 * @param ua - The user agent.
 * @returns The name and the version, such as “Chrome 157”, or “Unknown browser”.
 */
export function describeUserAgent(ua: string) {
  const tests: [RegExp, (version: string) => string][] = [
    [/Googlebot\//, () => 'Googlebot'],
    [/bingbot\//, () => 'Bingbot'],
    [/bot|crawler|spider/i, () => 'A bot'],
    [/Edg(?:e|A|iOS)?\/(\d+)/, v => `Edge ${v}`],
    [/OPR\/(\d+)/, v => `Opera ${v}`],
    [/SamsungBrowser\/(\d+(?:\.\d+)?)/, v => `Samsung Internet ${v}`],
    [/Firefox\/(\d+)/, v => `Firefox ${v}${/Android/.test(ua) ? ' for Android' : ''}`],
    [/Chrome\/(\d+)/, v => `Chrome ${v}${/Android/.test(ua) ? ' for Android' : ''}`],
    [/Version\/(\d+(?:\.\d+)?).*Safari/, v => (/iPhone|iPad|iPod/.test(ua) ? `Safari ${v} on iOS` : `Safari ${v}`)],
    [/MSIE (\d+)/, v => `Internet Explorer ${v}`],
    [/Trident\/.*rv:(\d+)/, v => `Internet Explorer ${v}`]
  ]

  for (const [pattern, name] of tests) {
    const match = ua.match(pattern)

    if (match) {
      return name(match[1] ?? '')
    }
  }

  return 'Unknown browser'
}

export type TokenType = 'group' | 'alt' | 'class' | 'escape' | 'quantifier' | 'anchor' | 'literal'

/**
 * Splits a regex's source into tokens for the highlight. Joined back, the texts give the source.
 * @param source - The regex's source.
 * @returns The tokens.
 */
export function tokenizeRegex(source: string) {
  const tokens: {
    type: TokenType
    text: string
  }[] = []
  let i = 0
  const push = (type: TokenType, text: string) => {
    const last = tokens.at(-1)

    if (type === 'literal' && last?.type === 'literal') {
      last.text += text
    } else {
      tokens.push({
        type,
        text
      })
    }
  }

  while (i < source.length) {
    const char = source[i] ?? ''

    if (char === '\\') {
      push('escape', source.slice(i, i + 2))
      i += 2
    } else if (char === '[') {
      let j = i + 1

      while (j < source.length && source[j] !== ']') {
        j += source[j] === '\\' ? 2 : 1
      }

      push('class', source.slice(i, j + 1))
      i = j + 1
    } else if (char === '(') {
      const prefix = source.startsWith('(?:', i) ? '(?:' : '('

      push('group', prefix)
      i += prefix.length
    } else if (char === ')') {
      push('group', ')')
      i++
    } else if (char === '|') {
      push('alt', '|')
      i++
    } else if (char === '{') {
      const end = source.indexOf('}', i)

      push('quantifier', source.slice(i, end + 1))
      i = end + 1
    } else if (char === '*' || char === '+' || char === '?') {
      push('quantifier', char)
      i++
    } else if (char === '^' || char === '$') {
      push('anchor', char)
      i++
    } else {
      push('literal', char)
      i++
    }
  }

  return tokens
}
