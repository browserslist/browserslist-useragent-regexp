/**
 * The code blocks' copy buttons.
 */
import { find } from '../../lib/utils.ts'
import { copy } from '../CopyButton/CopyButton.ts'

for (const [index, block] of [...document.querySelectorAll('[data-code-block]')].entries()) {
  const button = find('[data-code-copy]', block)
  const refusal = find('[data-code-refused]', block)

  refusal.id = `code_refused_${index}`

  button.addEventListener('click', () => {
    // Of a switch's codes, the one that shows
    const code = [...block.querySelectorAll('pre')].find(pre => getComputedStyle(pre).visibility === 'visible')

    if (code) {
      void copy(button, code, refusal)
    }
  })
}
