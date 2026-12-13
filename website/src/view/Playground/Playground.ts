import { find } from '../../lib/utils.ts'

const container = find('[data-id=interactive]')
// The playground's one live status
const status = find('[data-id=status]')
const result = find('[data-id=browsers]')
const hedgehog = find('[data-id=hedgehog]')

/**
 * Brings the playground's top into view.
 */
export function scrollToInteractive() {
  container.scrollTo({
    top: 0
  })
  container.scrollIntoView()
}

/**
 * Says what a compile gave, a copy, or what an error means.
 * @param text - The words.
 */
export function announce(text: string) {
  status.textContent = ''
  requestAnimationFrame(() => {
    status.textContent = text
  })
}

/**
 * Shows or hides the result: the regex and the user agent check.
 * @param isShown - Whether the result shows.
 */
export function toggleResult(isShown: boolean) {
  result.hidden = !isShown
}

/**
 * Whether the result shows.
 * @returns Whether it does.
 */
export function isResultShown() {
  return !result.hidden
}

/**
 * Shows or hides the hedgehog, which stands for the result of an empty query.
 * @param isShown - Whether the hedgehog shows.
 */
export function toggleHedgehog(isShown: boolean) {
  hedgehog.hidden = !isShown
}

// Whether the page opened at the playground, and the reader has not scrolled or pressed anything
// since
let held = false

function release() {
  held = false
}

for (const type of [
  'wheel',
  'touchstart',
  'keydown',
  'pointerdown'
]) {
  addEventListener(type, release, {
    once: true,
    passive: true
  })
}

/**
 * Opens the page at the playground, for a link to a query: on a phone it stands under the docs. A
 * reload, Back and Forward keep the scroll that the browser restores.
 */
export function openAtInteractive() {
  const [navigation] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[]

  if (navigation?.type === 'navigate') {
    held = true
    scrollToInteractive()
  }
}

/**
 * Ends the room kept while the engine loads, at the first result or the failure. A page opened at
 * the playground is brought back to it: the code's font may have moved it by then, where the
 * browser doesn't anchor the scroll (Safari).
 */
export function endStart() {
  container.removeAttribute('data-starting')

  if (held) {
    requestAnimationFrame(scrollToInteractive)
  }
}
