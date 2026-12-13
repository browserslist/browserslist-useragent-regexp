import type { CompileResult } from './playground.ts'
import { getEngine } from './engine.ts'

// The first family, in the result's order, whose own regex accepts the user agent
function findFamily(result: CompileResult, ua: string) {
  for (const family of result.families) {
    if (family.regexes.some(source => new RegExp(source).test(ua))) {
      return family.family
    }
  }

  return null
}

const LOGOS_BY_NAME: [RegExp, string][] = [
  [/^Edge/, 'edge'],
  [/^Opera/, 'opera'],
  [/^Samsung/, 'samsung'],
  [/^Firefox .* for Android/, 'and_ff'],
  [/^Firefox/, 'firefox'],
  [/^Chrome .* for Android/, 'and_chr'],
  [/^Chrome|^Googlebot/, 'chrome'],
  [/^Safari .* on iOS/, 'ios_saf'],
  [/^Safari/, 'safari'],
  [/^Internet Explorer/, 'ie']
]
// What describeUserAgent says when it can't name a browser
const NO_NAMES = new Set(['Unknown browser', 'A bot'])

/**
 * Whether the regex matches a user agent, the user agent's name and the family whose logo stands
 * beside it.
 * @param result - The compile's result.
 * @param ua - The user agent.
 * @returns The name, such as “Chrome 157”, or null when it has none, whether the regex matches
 * and the family.
 */
export function describe(result: CompileResult, ua: string) {
  let name: string | null = getEngine().describeUserAgent(ua)

  if (NO_NAMES.has(name)) {
    name = null
  }

  // The Android Browser sends Safari's “Version/4.0”: it's named, as caniuse names it, by its
  // Android version
  const android = ua.match(/Android (\d+(?:\.\d+)?)/)

  if (name && android && name.startsWith('Safari ')) {
    name = `Android Browser ${android[1]}`
  }

  const matched = result.regex.test(ua)
  let family = matched ? findFamily(result, ua) : null

  if (!family && name) {
    const known = LOGOS_BY_NAME.find(([pattern]) => pattern.test(name))

    family = known ? known[1] : null
  }

  return {
    name,
    matched,
    family
  }
}
