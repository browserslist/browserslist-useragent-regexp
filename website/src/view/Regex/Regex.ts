/**
 * The regex in the chosen format. The RegExp and the JS module show the regex as tokens: its
 * syntax steps back, and each browser group's parts are underlined in the group's color. Both are
 * custom highlights over the code's one text node, which Regex.css styles: the text stays as
 * plain as the CLI command's and the JS API call's, so the regex breaks into the same lines with
 * or without them.
 */
import type { Part } from '../../lib/parts.ts'
import type { CompileResult } from '../../lib/playground.ts'
import { getEngine } from '../../lib/engine.ts'
import { GROUPS } from '../../lib/groups.ts'
import {
  createTag,
  find
} from '../../lib/utils.ts'
import {
  copy,
  resetCopy
} from '../CopyButton/CopyButton.ts'
import { updateLegend } from '../Legend/Legend.ts'

type Format = 'regexp' | 'module' | 'cli' | 'api'

const COPY_LABELS: Record<Format, string> = {
  regexp: 'Copy regex',
  module: 'Copy module',
  cli: 'Copy command',
  api: 'Copy API call'
}
const SELECTED_WORDS: Record<Format, string> = {
  regexp: 'regex',
  module: 'module',
  cli: 'command',
  api: 'API call'
}
// The CLI command and the JS API call have words, so their lines break between them, where the
// regex's lines break anywhere
const WITH_WORDS = new Set<Format>(['cli', 'api'])
// The tokens of the regex's syntax, which step back
const SYNTAX = new Set([
  'escape',
  'group',
  'alt',
  'quantifier',
  'anchor'
])
// The highlights: the syntax's, and a group's parts' as `regex-<group>` (Legend.ts finds a part
// under the pointer by that name). A browser without them shows the regex plain
const HIGHLIGHTS = ['regex-syntax', ...GROUPS.map(group => `regex-${group.id}`)]
const SUPPORTED = 'highlights' in CSS
const code = find('[data-id=regex_code]')
const note = find('[data-id=regex_note]')
const select = find<HTMLSelectElement>('[data-id=form_format]')
const button = find('[data-id=copy]')
const label = find('[data-id=copy_label]')
const refusal = find('[data-id=copy_refused]')
let current: CompileResult | null = null
// The result shown is the last one, under an error or a warning about the field's query
let stale = false
let beforeCopy: (() => void) | null = null
// Each result's parts, found once however often the format changes
const partsOf = new WeakMap<CompileResult, Part[]>()

function getFormat() {
  return select.value as Format
}

function getParts(result: CompileResult) {
  let parts = partsOf.get(result)

  if (!parts) {
    parts = getEngine().findParts(result.source, result.families)
    partsOf.set(result, parts)
  }

  return parts
}

function clearHighlights() {
  if (SUPPORTED) {
    for (const name of HIGHLIGHTS) {
      CSS.highlights.delete(name)
    }
  }
}

// The format's text, the regex in it highlighted: the literal is the regex between its slashes,
// which step back as its syntax does, and the module adds its words around it
function renderRegex(result: CompileResult, text: string) {
  code.textContent = text
  clearHighlights()

  const node = code.firstChild

  if (!SUPPORTED || !node) {
    updateLegend(null)

    return
  }

  const range = (start: number, end: number) => new StaticRange({
    startContainer: node,
    startOffset: start,
    endContainer: node,
    endOffset: end
  })
  // Where the regex's source starts and ends in the text, between the literal's slashes
  const from = text.indexOf(`/${result.source}/`) + 1
  const to = from + result.source.length
  const syntax = [range(from - 1, from), range(to, to + 1)]
  let offset = from

  for (const token of getEngine().tokenizeRegex(result.source)) {
    if (SYNTAX.has(token.type)) {
      syntax.push(range(offset, offset + token.text.length))
    }

    offset += token.text.length
  }

  CSS.highlights.set('regex-syntax', new Highlight(...syntax))

  const parts = getParts(result)

  for (const group of GROUPS) {
    const ranges = parts
      .filter(part => part.group === group.id)
      .map(part => range(from + part.start, from + part.end))

    if (ranges.length) {
      CSS.highlights.set(`regex-${group.id}`, new Highlight(...ranges))
    }
  }

  updateLegend(parts)
}

// The CLI command and the JS API call: plain text, with no legend
function renderPlain(text: string) {
  code.textContent = text
  clearHighlights()
  updateLegend(null)
}

function renderLabels() {
  const format = getFormat()

  label.textContent = stale
    ? COPY_LABELS[format].replace('Copy ', 'Copy last ')
    : COPY_LABELS[format]
  refusal.textContent = `Copying was blocked. The ${stale ? 'last ' : ''}${SELECTED_WORDS[format]} is selected, so you can copy it yourself.`
}

function render() {
  if (!current) {
    return
  }

  const format = getFormat()

  code.parentElement?.toggleAttribute('data-wrap-words', WITH_WORDS.has(format))

  if (format === 'regexp') {
    renderRegex(current, current.literal)
  } else if (format === 'module') {
    renderRegex(current, current.module)
  } else if (format === 'cli') {
    renderPlain(current.cli.command)
  } else {
    renderPlain(current.api)
  }

  const missing = format === 'cli' ? current.cli.missing : []

  if (missing.length) {
    const names = missing.flatMap((key, index) => {
      const name = createTag('code', [], key)

      return index ? [' and ', name] : [name]
    })
    const them = missing.length > 1 ? 'them' : 'it'

    note.replaceChildren(
      'The CLI can’t turn off ',
      ...names,
      `, so this command prints the regex with ${them} on. Use the JS API call to turn ${them} off.`
    )
  }

  note.hidden = missing.length === 0
  renderLabels()
  resetCopy(button, refusal)
}

/**
 * Shows a new result.
 * @param result - The compile's result.
 */
export function updateRegex(result: CompileResult) {
  current = result
  render()
}

/**
 * Names the result as the last one while the field's query has none of its own. Each compile
 * that leaves a result on the screen calls it, so it also hides a refused copy's message, which
 * spoke of the text that copy selected, as a new result's render does.
 * @param isStale - Whether the result is the last one.
 */
export function setStale(isStale: boolean) {
  resetCopy(button, refusal)

  if (stale !== isStale) {
    stale = isStale
    renderLabels()
  }
}

/**
 * Sets what runs before a copy: a copy pressed while a compile waits copies the new result.
 * @param callback - What runs.
 */
export function onBeforeCopy(callback: () => void) {
  beforeCopy = callback
}

select.addEventListener('change', render)

button.addEventListener('click', () => {
  beforeCopy?.()
  void copy(button, code, refusal)
})
