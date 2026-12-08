/**
 * “Test a user agent”: a sample or a pasted user agent, and whether the regex matches it.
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

const select = find<HTMLSelectElement>('[data-id=agent_sample]')
const textarea = find<HTMLTextAreaElement>('[data-id=agent_textarea]')
const verdict = find('[data-id=verdict_agent]')
// Firefox has no field-sizing, so the field takes its text's height from script
const SIZES_ITSELF = CSS.supports('field-sizing', 'content')
let current: CompileResult | null = null
// The person's own user agent, the last text they typed or pasted, which Custom brings back
let own = ''

interface Sample {
  id: string
  name: string
  ua: string
}

function findSample(predicate: (sample: Sample) => boolean) {
  return getEngine().SAMPLE_USER_AGENTS.find(predicate)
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
    const sample = findSample(item => item.ua === ua)

    said = renderVerdict(
      verdict,
      current,
      ua,
      (name, matched) => {
        const subject = name ?? 'This user agent'

        return matched ? `${subject} matches.` : `${subject} doesn’t match.`
      },
      sample?.name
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

/**
 * Fills the samples, once the engine has loaded, and shows the first one.
 */
export function setupAgent() {
  const samples = getEngine().SAMPLE_USER_AGENTS
  const custom = createTag('option', [], 'Custom')

  custom.value = ''
  select.replaceChildren(
    ...samples.map((sample) => {
      const option = createTag('option', [], sample.name)

      option.value = sample.id

      return option
    }),
    custom
  )

  const [first] = samples

  if (first) {
    select.value = first.id
    textarea.value = first.ua
  }

  fitHeight()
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
    // Custom: the person's own user agent comes back, or the field empties for one. Focus stays
    // on the select, so its arrow keys keep walking the samples (WCAG 3.2.2)
    textarea.value = own
    fitHeight()
    check(true)
  }
})

const checkTyped = debounce(() => {
  const known = findSample(item => item.ua === textarea.value.trim())

  select.value = known ? known.id : ''
  check(true)
}, 150)

textarea.addEventListener('input', () => {
  own = textarea.value
  fitHeight()
  checkTyped()
})

if (!SIZES_ITSELF) {
  addEventListener('resize', debounce(fitHeight, 100))
}
