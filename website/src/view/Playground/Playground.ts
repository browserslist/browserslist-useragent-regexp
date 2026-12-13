import {
  find,
  safeDecode
} from '../../lib/utils.ts'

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

// Whether the reader has scrolled or pressed anything since the page opened
let moved = false

function onMove() {
  moved = true
}

for (const type of [
  'wheel',
  'touchstart',
  'keydown',
  'pointerdown'
]) {
  addEventListener(type, onMove, {
    once: true,
    passive: true
  })
}

/**
 * Ends the room kept while the engine loads, at the first result or the failure. On a phone the
 * playground then grows above the docs, so a link to a docs' section, such as #cli, is brought
 * back into view where the browser doesn't anchor the scroll (Safari).
 */
export function endStart() {
  container.removeAttribute('data-starting')

  const hash = location.hash.slice(1)
  const target = hash && document.getElementById(safeDecode(hash))

  if (target && !moved && !container.contains(target)) {
    requestAnimationFrame(() => target.scrollIntoView())
  }
}
