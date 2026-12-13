/**
 * The compile's time, and the button that hides the docs, kept as `?results` in the address.
 */
import {
  find,
  formatNumber
} from '../../lib/utils.ts'

const time = find('[data-id=versions_ms]')
const docs = find('[data-id=versions_docs]')
// The button's words as written: innerText would read them with their line breaks, and writing
// them back would turn those into <br>s
const HIDE_DOCS = docs.textContent.trim()
// Set when the page may not change its address, as in a sandboxed frame; the choice then lives
// in the page alone
let withoutDocsFallback: boolean | null = null

/**
 * Shows how long the compile took.
 * @param ms - The compile's time.
 */
export function updateVersions(ms: number) {
  time.textContent = `${formatNumber(Math.max(1, Math.round(ms)))} ms`
}

function isWithoutDocs() {
  return withoutDocsFallback ?? new URLSearchParams(location.search).has('results')
}

function parseUrl() {
  const withoutDocs = isWithoutDocs()

  docs.textContent = withoutDocs ? 'Show docs' : HIDE_DOCS
  document.body.toggleAttribute('data-without-docs', withoutDocs)
}

docs.addEventListener('click', () => {
  const next = !isWithoutDocs()
  const params = new URLSearchParams(location.search)

  if (next) {
    params.set('results', '')
  } else {
    params.delete('results')
  }

  const search = params.size ? `?${params.toString().replace(/=(&|$)/g, '$1')}` : ''

  try {
    history.pushState(null, '', location.pathname + search + location.hash)
  } catch {
    withoutDocsFallback = next
  }

  // On a phone the docs come and go above the button: the page scrolls by as much, so the button
  // stays under the finger. Safari doesn't anchor the scroll itself
  const { top } = docs.getBoundingClientRect()

  parseUrl()
  scrollBy(0, docs.getBoundingClientRect().top - top)
})

addEventListener('popstate', parseUrl)
parseUrl()
