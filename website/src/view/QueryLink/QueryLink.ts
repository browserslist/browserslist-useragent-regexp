/**
 * A query link loads its query into the form in place. It carries the query and, in
 * data-options, the options it turns on; the rest of the options go back to their defaults.
 */
import type { Options } from '../../lib/options.ts'
import { onPress } from '../../lib/press.ts'
import {
  compileSoon,
  focusForm,
  setFormValues
} from '../Form/Form.ts'
import { scrollToInteractive } from '../Playground/Playground.ts'

for (const link of document.querySelectorAll<HTMLAnchorElement>('a[data-query]')) {
  const query = link.dataset.query ?? ''
  const options: Options = Object.fromEntries(
    (link.dataset.options ?? '')
      .split(/\s+/)
      .filter(Boolean)
      .map(key => [key, true])
  )
  // An example in the empty field's placeholder hides once the field holds it (Form.css), so
  // focus moves to the field. The docs' links keep their focus
  const inPlaceholder = Boolean(link.closest('[data-id=form_placeholder]'))

  onPress(link, (event, pointer) => {
    // A click with a modifier key opens the link as the browser does, in a new tab or a window,
    // with its href; a plain click loads the query in place
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) {
      return
    }

    event.preventDefault()
    setFormValues({
      query,
      options
    })

    // A touch or a pen leaves focus where it was: on a phone a focused field brings up the
    // on-screen keyboard over the regex the press has just asked for
    if (inPlaceholder && pointer !== 'touch' && pointer !== 'pen') {
      focusForm()
    }

    // The compile runs after the next paint, so the loader shows first. When the form already
    // holds the query, the status says the result again
    compileSoon(true)

    const { top } = link.getBoundingClientRect()

    scrollToInteractive()

    // A press with no pointer on a docs link that the scroll moved away from, as where the
    // playground stands under the docs, sends focus to the query field, now in view, so the next
    // Tab reaches the result. A pointer's or a finger's press leaves focus where it was
    if (!inPlaceholder && !pointer && link.getBoundingClientRect().top !== top) {
      focusForm({
        preventScroll: true
      })
    }
  })
}
