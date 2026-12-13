/**
 * “Test a user agent”: the visitor's user agent, a sample or a pasted one, and whether the regex
 * matches it.
 */
import type { CompileResult } from '../../lib/playground.ts'
import { getEngine } from '../../lib/engine.ts'
import {
  createTag,
  debounce,
  find
} from '../../lib/utils.ts'
import { announce } from '../Playground/Playground.ts'
import { renderVerdict } from '../Verdict/Verdict.ts'

const section = find('[data-id=agent]')
const select = find<HTMLSelectElement>('[data-id=agent_sample]')
const textarea = find<HTMLTextAreaElement>('[data-id=agent_textarea]')
const verdict = find('[data-id=verdict_agent]')
// Firefox has no field-sizing, so the field takes its text's height from script
const SIZES_ITSELF = CSS.supports('field-sizing', 'content')
const VISITOR = 'visitor'
let current: CompileResult | null = null
// The last text typed, pasted or put in from the docs, which Custom brings back
let typed = ''

interface Sample {
  id: string
  name: string
  ua: string
}

// The visitor's browser is the first sample, so the check opens with its user agent
let samples: Sample[] = []

function findSample(predicate: (sample: Sample) => boolean) {
  return samples.find(predicate)
}

// What the verdict names: a sample by its name, and the visitor's browser and a typed user agent
// by the browser found in them
function getSubject(sample: Sample | undefined, browser: string | null) {
  if (sample?.id === VISITOR) {
    return browser ? `Your browser, ${browser},` : 'Your browser'
  }

  return sample?.name ?? browser ?? 'This user agent'
}

// The verdict says its sentence through the page's status only when the person changed the user
// agent, not on every compile
function check(isChange = false) {
  if (!current) {
    return
  }

  const ua = textarea.value.trim()
  let said: string | null

  if (ua) {
    const sample = findSample(item => item.id === select.value)

    said = renderVerdict(
      verdict,
      current,
      ua,
      (browser, matched) => `${getSubject(sample, browser)} ${matched ? 'matches' : 'doesn’t match'}.`
    )
  } else {
    said = 'Paste a user agent or choose a sample.'
    verdict.textContent = said
  }

  if (isChange && said) {
    announce(said)
  }
}

// A hidden field has no height to measure: it is measured again once the result shows
function fitHeight() {
  if (SIZES_ITSELF || !textarea.getClientRects().length) {
    return
  }

  textarea.style.setProperty('--user-agent-check-size-height', 'auto')

  // The text's height leaves out the field's edge, which its height holds
  const edge = textarea.offsetHeight - textarea.clientHeight

  textarea.style.setProperty('--user-agent-check-size-height', `${textarea.scrollHeight + edge}px`)
}

// Puts a user agent into the field, and names it in the select: its sample, or Custom
function setUserAgent(ua: string) {
  textarea.value = ua
  select.value = findSample(item => item.ua === ua)?.id ?? ''
  fitHeight()
}

/**
 * Fills the samples, once the engine has loaded, and shows the visitor's browser, or the user
 * agent that the docs have put in by then.
 */
export function setupAgent() {
  const custom = createTag('option', [], 'Custom')

  custom.value = ''
  samples = [
    {
      id: VISITOR,
      name: 'Your browser',
      ua: navigator.userAgent
    },
    ...getEngine().SAMPLE_USER_AGENTS
  ]
  select.replaceChildren(
    ...samples.map((sample) => {
      const option = createTag('option', [], sample.name)

      option.value = sample.id

      return option
    }),
    custom
  )

  setUserAgent(typed || navigator.userAgent)
}

/**
 * Puts a user agent into the field, as one pasted there, and checks it.
 * @param ua - The user agent.
 */
export function checkUserAgent(ua: string) {
  typed = ua
  setUserAgent(ua)
  check(true)
}

/**
 * Brings the check into view.
 */
export function scrollToAgent() {
  section.scrollIntoView({
    block: 'nearest'
  })
}

/**
 * Moves focus to the field.
 * @param options - Focus's own options, such as preventScroll.
 */
export function focusAgent(options?: FocusOptions) {
  textarea.focus(options)
}

/**
 * Shows a sample and checks it.
 * @param id - The sample's id.
 */
export function chooseSample(id: string) {
  const sample = findSample(item => item.id === id)

  if (sample) {
    select.value = id
    textarea.value = sample.ua
    fitHeight()
    check(true)
  }
}

/**
 * Checks the user agent against a new result. Each result shows the field, so its height is
 * measured here too.
 * @param result - The compile's result.
 */
export function updateAgent(result: CompileResult) {
  current = result
  fitHeight()
  check()
}

select.addEventListener('change', () => {
  if (select.value) {
    chooseSample(select.value)
  } else {
    // Custom: the text typed last comes back, or the field empties for one. Focus stays on the
    // select, so its arrow keys keep walking the samples (WCAG 3.2.2)
    textarea.value = typed
    fitHeight()
    check(true)
  }
})

const checkTyped = debounce(() => check(true), 150)

textarea.addEventListener('input', () => {
  typed = textarea.value
  // At once: a compile may come before the check, and the verdict names what the select holds
  select.value = findSample(item => item.ua === typed.trim())?.id ?? ''
  fitHeight()
  checkTyped()
})

if (!SIZES_ITSELF) {
  addEventListener('resize', debounce(fitHeight, 100))
}
