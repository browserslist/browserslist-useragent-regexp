/**
 * The legend of the regex's highlight: a toggle button per browser group with a part of the
 * regex. Pointing at a button or at a part, or the keyboard's focus on a button, previews the
 * group: the other groups' underlines step back. A press pins the group, one at a time, until a
 * second press, or until a compile leaves the group no part.
 */
import type { Part } from '../../lib/parts.ts'
import { GROUPS } from '../../lib/groups.ts'
import { find } from '../../lib/utils.ts'

// The regex's block, which holds the regex and the legend
const regex = find('[data-id=regex]')
const code = find('[data-id=regex_code]')
const legend = find('[data-id=legend]')

// Chrome's highlightsFromPoint, which TypeScript's DOM types don't have yet
interface PointHighlights extends HighlightRegistry {
  highlightsFromPoint(x: number, y: number): { highlight: Highlight }[]
}

let pinned: string | null = null
let previewed: string | null = null
const buttons = [...legend.querySelectorAll<HTMLElement>('[data-group]')]

// The group shown is the one previewed, else the pinned one: every other group's underlines, in
// the regex and here, step back
function show() {
  const shown = previewed ?? pinned

  if (shown) {
    regex.dataset.shown = shown
  } else {
    delete regex.dataset.shown
  }

  // Safari on iOS repaints the highlights only when a style of the code itself changes, not when
  // theirs alone do. The code has no line of its own, so this color draws nothing
  code.style.textDecorationColor = shown ? `var(--browser-${shown})` : ''

  for (const button of buttons) {
    button.toggleAttribute('data-dimmed', shown !== null && button.dataset.group !== shown)
    button.setAttribute('aria-pressed', String(button.dataset.group === pinned))
  }
}

// The group whose part is under the point: the highlight that Regex.ts names after it. A browser
// that can't find highlights at a point previews from the legend alone
function groupAt(x: number, y: number) {
  if (!('highlights' in CSS) || !('highlightsFromPoint' in CSS.highlights)) {
    return null
  }

  for (const { highlight } of (CSS.highlights as PointHighlights).highlightsFromPoint(x, y)) {
    const group = GROUPS.find(({ id }) => CSS.highlights.get(`regex-${id}`) === highlight)

    if (group) {
      return group.id
    }
  }

  return null
}

function preview(group: string | null) {
  if (group !== previewed) {
    previewed = group
    show()
  }
}

/**
 * Shows the buttons of the groups with parts, after each render of the regex.
 * @param parts - The regex's parts, or null while the format shows no regex: the legend hides
 * then, and the pin waits for the regex to show again.
 */
export function updateLegend(parts: Part[] | null) {
  const groups = new Set<string>(parts ? parts.map(part => part.group) : [])

  for (const button of buttons) {
    button.hidden = !groups.has(button.dataset.group ?? '')
  }

  legend.hidden = groups.size === 0

  if (parts && pinned !== null && !groups.has(pinned)) {
    pinned = null
  }

  previewed = null
  show()
}

legend.addEventListener('click', (event) => {
  const button = event.target instanceof Element && event.target.closest<HTMLElement>('[data-group]')

  if (button) {
    pinned = pinned === button.dataset.group ? null : button.dataset.group ?? null
    show()
  }
})

// Pointing at a button or at a part previews its group; pointing anywhere else ends it
function point(event: PointerEvent) {
  const target = event.target instanceof Element ? event.target : null
  const button = target?.closest<HTMLElement>('[data-group]')

  if (button) {
    preview(button.dataset.group ?? null)
  } else if (target && code.contains(target)) {
    preview(groupAt(event.clientX, event.clientY))
  } else {
    preview(null)
  }
}

regex.addEventListener('pointerover', point)
regex.addEventListener('pointermove', point)
regex.addEventListener('pointerleave', () => preview(null))

// The keyboard's focus previews too. A click's focus doesn't, so a second press shows the
// unpinned regex as soon as the pointer leaves
legend.addEventListener('focusin', (event) => {
  if (event.target instanceof HTMLElement && event.target.matches(':focus-visible')) {
    preview(event.target.dataset.group ?? null)
  }
})
legend.addEventListener('focusout', () => preview(null))
