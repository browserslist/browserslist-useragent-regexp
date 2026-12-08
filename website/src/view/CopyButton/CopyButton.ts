/**
 * Copies a code's text. The button says “Copied” for a moment after a copy; a refused copy
 * selects the text and says why, in the refusal the button names.
 */
import { announce } from '../Playground/Playground.ts'

const COPIED_MS = 1600
const timers = new WeakMap<HTMLElement, ReturnType<typeof setTimeout>>()
// Per button, what hides its refusal once the text it selected is no longer selected
const watchers = new Map<HTMLElement, () => void>()

function selectText(node: Node) {
  const range = document.createRange()
  const selection = getSelection()

  range.selectNodeContents(node)
  selection?.removeAllRanges()
  selection?.addRange(range)
}

// Whether the selection holds all of the node's text. The range is clipped to the node first, as
// a browser may move the selection's ends into the node's text
function isSelected(node: Node) {
  const selection = getSelection()

  if (!selection?.rangeCount) {
    return false
  }

  const range = selection.getRangeAt(0).cloneRange()
  const whole = document.createRange()

  whole.selectNodeContents(node)

  if (range.compareBoundaryPoints(Range.START_TO_START, whole) < 0) {
    range.setStart(whole.startContainer, whole.startOffset)
  }

  if (range.compareBoundaryPoints(Range.END_TO_END, whole) > 0) {
    range.setEnd(whole.endContainer, whole.endOffset)
  }

  return range.toString() === whole.toString()
}

/**
 * Takes the button back to rest: no “Copied”, no refusal.
 * @param button - The copy button.
 * @param refusal - Its refusal.
 */
export function resetCopy(button: HTMLElement, refusal?: HTMLElement) {
  button.removeAttribute('data-copied')
  clearTimeout(timers.get(button))

  if (refusal) {
    refusal.hidden = true
    button.removeAttribute('aria-describedby')
  }

  const watcher = watchers.get(button)

  if (watcher) {
    document.removeEventListener('selectionchange', watcher)
    watchers.delete(button)
  }
}

// The refusal says the text is selected, so it hides, and the button stops naming it, once
// anything leaves the text unselected: a click elsewhere, typing in a field, a new render, or an
// alert that took its command away
function watchSelection(button: HTMLElement, source: Node, refusal: HTMLElement) {
  const watcher = () => {
    if (!source.isConnected || !isSelected(source)) {
      resetCopy(button, refusal)
    }
  }

  watchers.set(button, watcher)
  document.addEventListener('selectionchange', watcher)
}

/**
 * Copies a node's text.
 * @param button - The copy button.
 * @param source - The node whose text it copies.
 * @param refusal - What it says when the browser refuses the copy.
 */
export async function copy(button: HTMLElement, source: Node, refusal: HTMLElement) {
  resetCopy(button, refusal)

  try {
    await navigator.clipboard.writeText(source.textContent ?? '')
  } catch {
    selectText(source)
    refusal.hidden = false
    button.setAttribute('aria-describedby', refusal.id)
    announce((refusal.textContent ?? '').replace(/\s+/g, ' ').trim())
    watchSelection(button, source, refusal)

    return
  }

  button.toggleAttribute('data-copied', true)
  announce('Copied.')
  timers.set(
    button,
    setTimeout(() => button.removeAttribute('data-copied'), COPIED_MS)
  )
}
