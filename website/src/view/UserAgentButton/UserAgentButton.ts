/**
 * A user agent button checks its user agent against the regex the playground shows.
 */
import { isEngineLoaded } from '../../lib/engine.ts'
import { onPress } from '../../lib/press.ts'
import { resetForm } from '../Form/Form.ts'
import {
  isResultShown,
  scrollToInteractive
} from '../Playground/Playground.ts'
import {
  checkUserAgent,
  focusAgent,
  scrollToAgent
} from '../UserAgentCheck/UserAgentCheck.ts'

for (const button of document.querySelectorAll<HTMLButtonElement>('button[data-user-agent]')) {
  onPress(button, (_event, pointer) => {
    // An empty query, or a first one that fails, gives no regex to check against: the page's own
    // first query does
    if (isEngineLoaded() && !isResultShown()) {
      resetForm()
    }

    const { top } = button.getBoundingClientRect()

    checkUserAgent(button.dataset.userAgent ?? '')

    // While the library loads, the playground says so, and its first result checks the user agent
    if (!isResultShown()) {
      scrollToInteractive()

      return
    }

    scrollToAgent()

    // As with a query link: a press with no pointer that the scroll moved away from sends focus
    // to what it changed
    if (!pointer && button.getBoundingClientRect().top !== top) {
      focusAgent({
        preventScroll: true
      })
    }
  })
}
