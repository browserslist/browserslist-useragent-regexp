/**
 * The six options. The markup carries their defaults (defaultChecked) and the state they give; an
 * option that has no effect with the others is disabled, and the reason shows under the grid.
 */
import {
  type OptionKey,
  type Options,
  getOptionDisabledReason
} from '../../lib/options.ts'
import { find } from '../../lib/utils.ts'

const fieldset = find('[data-id=options]')
const reason = find('[data-id=options_reason]')
const inputs = [...fieldset.querySelectorAll<HTMLInputElement>('input[type=checkbox]')]

export const OPTION_KEYS = inputs.map(input => input.name as OptionKey)

function getCheckedOptions(): Options {
  return Object.fromEntries(inputs.map(input => [input.name, input.checked]))
}

/**
 * The options as they apply: one that has no effect counts as off, so it stays out of the
 * compile, the hash and the outputs. Its checkbox keeps its tick for when it applies again.
 * @returns The options.
 */
export function getOptions(): Options {
  const checked = getCheckedOptions()

  return Object.fromEntries(inputs.map(input => [input.name, input.checked && !getOptionDisabledReason(input.name, checked)]))
}

/**
 * The options' defaults, as the markup holds them.
 * @returns The options.
 */
export function getDefaultOptions(): Options {
  return Object.fromEntries(inputs.map(input => [input.name, input.defaultChecked]))
}

/**
 * Sets the options.
 * @param options - The options; those missing go back to their defaults.
 */
export function setOptions(options: Options = {}) {
  for (const input of inputs) {
    input.checked = options[input.name as OptionKey] ?? input.defaultChecked
  }

  syncOptions()
}

function createCode(text: string) {
  const code = document.createElement('code')

  code.textContent = text

  return code
}

// Options that share a reason share one sentence naming them, its verb agreeing:
// “allowHigherVersions and allowVersionsGap don’t apply to unsupported browsers.”
function reasonNodes(options: Options) {
  const reasons = new Map<string, string[]>()

  for (const input of inputs) {
    const text = getOptionDisabledReason(input.name, options)

    if (text) {
      reasons.set(text, [...reasons.get(text) ?? [], input.name])
    }
  }

  const nodes: (Node | string)[] = []

  for (const [text, keys] of reasons) {
    const many = keys.length > 1
    const words = text
      .replace(/^Doesn’t apply/, many ? 'don’t apply' : 'doesn’t apply')
      .replace(/^Works/, many ? 'work' : 'works')

    if (nodes.length) {
      nodes.push(' ')
    }

    keys.forEach((key, index) => {
      if (index) {
        nodes.push(' and ')
      }

      nodes.push(createCode(key))
    })

    // Option names in the reason, such as allowHigherVersions, stand in code type too
    words.split(/\b(allowHigherVersions)\b/).forEach((part, index) => {
      if (index % 2) {
        nodes.push(createCode(part))
      } else {
        nodes.push(index === 0 ? ` ${part}` : part)
      }
    })
  }

  return nodes
}

/**
 * Disables the options that have no effect with the others, and says why.
 */
export function syncOptions() {
  const options = getCheckedOptions()

  for (const input of inputs) {
    const disabled = Boolean(getOptionDisabledReason(input.name, options))

    input.disabled = disabled

    if (disabled) {
      input.setAttribute('aria-describedby', reason.id)
    } else {
      input.removeAttribute('aria-describedby')
    }
  }

  const nodes = reasonNodes(options)

  reason.replaceChildren(...nodes)
  reason.hidden = nodes.length === 0
}
