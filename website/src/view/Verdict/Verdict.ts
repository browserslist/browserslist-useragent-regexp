/**
 * Whether a user agent matches, said in words, with the browser's logo.
 */
import type { CompileResult } from '../../lib/playground.ts'
import { describe } from '../../lib/browsers.ts'
import {
  createTag,
  find
} from '../../lib/utils.ts'

// The logos by family. Node has none: only the verdicts show a logo, and Node has no user agent
const LOGOS = Object.fromEntries(
  Object.entries(import.meta.glob<string>('../../assets/BrowserLogos/*.svg', {
    eager: true,
    query: '?url',
    import: 'default'
  })).map(([path, url]) => [path.replace(/^.*\/|\.svg$/g, ''), url])
)
const visitor = find('[data-id=verdict_visitor]')

/**
 * Says whether the regex matches a user agent.
 * @param element - The verdict.
 * @param result - The compile's result.
 * @param ua - The user agent.
 * @param sentence - The sentence for the browser's name, or null when it has none, and whether it
 * matches.
 * @param name - What names the user agent instead, such as a sample's name.
 * @returns The sentence.
 */
export function renderVerdict(
  element: HTMLElement,
  result: CompileResult,
  ua: string,
  sentence: (name: string | null, matched: boolean) => string,
  name?: string
) {
  const described = describe(result, ua)
  const nodes: HTMLElement[] = []
  const logo = described.family && LOGOS[described.family]

  if (logo) {
    const icon = createTag('img')

    icon.src = logo
    icon.alt = ''
    nodes.push(icon)
  }

  const text = createTag('span', [], sentence(name ?? described.name, described.matched))

  nodes.push(text)
  element.replaceChildren(...nodes)

  return text.textContent
}

/**
 * Says whether the regex matches the visitor's browser.
 * @param result - The compile's result.
 */
export function updateVisitor(result: CompileResult) {
  renderVerdict(visitor, result, navigator.userAgent, (name, matched) => {
    const subject = name ? `Your browser, ${name},` : 'Your browser'

    return matched ? `${subject} matches.` : `${subject} doesn’t match.`
  })
}
