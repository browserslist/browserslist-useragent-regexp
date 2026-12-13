/**
 * The form: compiles the query in the browser with the library. A submit changes the address and
 * updates the view; typing submits after 300 ms; the address's hash restores the form.
 */
import type { Options } from '../../lib/options.ts'
import {
  getEngine,
  isEngineLoaded,
  loadEngine
} from '../../lib/engine.ts'
import {
  cloneTemplate,
  find,
  formatCount,
  safeDecode
} from '../../lib/utils.ts'
import { writeAlert } from '../Alert/Alert.ts'
import { copy } from '../CopyButton/CopyButton.ts'
import {
  OPTION_KEYS,
  getDefaultOptions,
  getOptions,
  setOptions,
  syncOptions
} from '../Options/Options.ts'
import {
  announce,
  endStart,
  openAtInteractive,
  toggleHedgehog,
  toggleResult
} from '../Playground/Playground.ts'
import {
  onBeforeCopy,
  setStale,
  updateRegex
} from '../Regex/Regex.ts'
import {
  setupAgent,
  updateAgent
} from '../UserAgentCheck/UserAgentCheck.ts'
import { updateVersions } from '../Versions/Versions.ts'

interface FormValues {
  query: string
  options: Options
}

const form = find<HTMLFormElement>('[data-id=form]')
const title = find('[data-id=form_title]')
const formCoverage = find('[data-id=form_coverage]')
const textarea = find<HTMLTextAreaElement>('[data-id=form_textarea]')
const messages = find('[data-id=form_messages]')
const loader = find('[data-id=form_loader]')
const errorTemplate = find<HTMLTemplateElement>('[data-id=form_error_template]')
const warningTemplate = find<HTMLTemplateElement>('[data-id=form_warning_template]')
const commandTemplate = find<HTMLTemplateElement>('[data-id=form_command_template]')
const ERROR_ID = 'form_error'
// The query an empty hash stands for: the field's markup holds it
const DEFAULT_QUERY = textarea.defaultValue
// The warning for a query the page can't run
const CANT_RUN = 'This page can’t run region, “supports”, “extends” or “in my stats” queries. Run this one with the CLI:'
// What browserslist says of “in my stats”, which needs a project's own statistics
const NO_STATS = 'Custom usage statistics was not provided'
// `browserslist config` asks for the project's own config, which the page doesn't have, so
// browserslist gives `defaults` for it with no error, where the CLI reads the project's config.
// The page offers the CLI command for it, as for the queries it can't run
const READS_CONFIG = /\bbrowserslist config\b/i
const CANT_READ_CONFIG = 'This page can’t read your project’s Browserslist config. Run this query with the CLI in your project:'
// What the loader says the form waits for: the library while it loads, then a compile, which
// runs in the page
const LOADING = 'Loading…'
const COMPILING = 'Compiling…'
// The last good result's regex length, which stays in place under an error
let shownLength: number | null = null
let prev: string | null = null
// The library failed to load, so nothing compiles and the error alert stays the one message
let failed = false

// The field's text as browserslist reads a .browserslistrc: without # comments, its lines and
// commas joined into one query. The field and the hash keep the text as written
function normalizeQuery(text: string) {
  return text
    .split('\n')
    .map(line => line.replace(/#.*$/, ''))
    .join(',')
    .split(',')
    .map(part => part.trim())
    .filter(Boolean)
    .join(', ')
}

function getFormData(): FormValues {
  return {
    query: textarea.value,
    options: getOptions()
  }
}

/**
 * The query and the options that differ from their defaults, as the hash holds them. The query
 * is always written, so an empty one stays empty on reload.
 * @param query - The query.
 * @param options - The options.
 * @returns The hash's parameters.
 */
export function toParams(query: string, options: Options) {
  const urlParams = new URLSearchParams()
  const defaults = getDefaultOptions()

  urlParams.set('q', query)

  for (const key of OPTION_KEYS) {
    const value = options[key] ?? defaults[key]

    if (value !== defaults[key]) {
      urlParams.set(key, String(value))
    }
  }

  return urlParams
}

// A hash that names an element, such as #options, is a link to the docs and gives null. Any other
// hash is the form's state; an empty one is the rest state, `defaults`. A bare `%`, as in a query
// typed into the address, stays itself, as URLSearchParams reads it
function getUrlParams(): FormValues | null {
  const hash = location.hash.slice(1)

  if (hash && document.getElementById(safeDecode(hash))) {
    return null
  }

  const urlParams = new URLSearchParams(hash)
  const options: Options = {}

  for (const key of OPTION_KEYS) {
    if (urlParams.has(key)) {
      options[key] = urlParams.get(key) === 'true'
    }
  }

  return {
    query: urlParams.get('q') ?? DEFAULT_QUERY,
    options
  }
}

// A field of only spaces and line breaks holds no query, as an empty one, but :placeholder-shown
// doesn't match it: `blank` shows the placeholder and its examples over it too
function markBlank() {
  const { value } = textarea

  textarea.parentElement?.toggleAttribute('data-blank', value !== '' && value.trim() === '')
}

/**
 * Sets the field and the options.
 * @param values - The query and the options; those missing go back to their defaults.
 */
export function setFormValues({ query, options }: FormValues) {
  textarea.value = query
  markBlank()
  setOptions(options)
}

/**
 * Submits the form, as a press does.
 */
export function submitForm() {
  form.dispatchEvent(new Event('submit', {
    cancelable: true
  }))
}

/**
 * Takes the form back to the query the page opens with, and compiles it.
 */
export function resetForm() {
  setFormValues({
    query: DEFAULT_QUERY,
    options: {}
  })
  submitForm()
}

/**
 * Moves focus to the query field.
 * @param options - Focus's own options, such as preventScroll.
 */
export function focusForm(options?: FocusOptions) {
  textarea.focus(options)
}

function clearMessages() {
  messages.replaceChildren()
  textarea.removeAttribute('aria-errormessage')
  textarea.removeAttribute('aria-invalid')
  textarea.removeAttribute('aria-describedby')
}

// Adds an error; with `alert`, in the alert role
function addError(message: string, id?: string, alert = true) {
  const error = cloneTemplate(errorTemplate)

  writeAlert(error, message)

  if (alert) {
    error.role = 'alert'
  }

  if (id) {
    error.id = id
  }

  messages.append(error)
}

// Adds a warning
function addWarning(message: string) {
  const warning = cloneTemplate(warningTemplate)

  writeAlert(find('[data-id=warning_words]', warning), message)
  messages.append(warning)
}

// An error that typing caused takes no alert role: `alert` is false
function showError(message: string, alert = true) {
  addError(message, ERROR_ID, alert)
  textarea.setAttribute('aria-errormessage', ERROR_ID)
  // aria-describedby too, as few screen readers read aria-errormessage
  textarea.setAttribute('aria-describedby', ERROR_ID)
  textarea.setAttribute('aria-invalid', 'true')
}

// Whether a compile waits in the queue
let waiting = false

// A query the browser can't run, with a button that copies the CLI command, which can. `words`
// say why it can't
function showBrowserOnly(query: string, options: Options, words: string) {
  const warning = cloneTemplate(commandTemplate)
  const command = find('[data-id=command_code]', warning)
  const refusal = find('[data-id=command_refused]', warning)
  const button = find('[data-id=command_copy]', warning)

  command.textContent = getEngine().getCliCommand(query, options).command
  writeAlert(find('[data-id=command_words]', warning), words)

  // As the regex's copy, a press while a compile waits runs it first and copies what the form
  // then offers: the new query's command, pressed on the new warning's button, which takes the
  // focus. A query that now compiles, or fails, has no command: focus goes back to the field,
  // the part that stays
  button.addEventListener('click', () => {
    if (waiting && !failed) {
      submitForm()

      if (!button.isConnected) {
        const next = messages.querySelector<HTMLElement>('[data-id=command_copy]')

        if (next) {
          next.focus()
          next.click()
        } else {
          focusForm()
        }

        return
      }
    }

    void copy(button, command, refusal)
  })

  messages.append(warning)
}

// Under an error or a warning the last result stays, named as the last one
function markStale(stale: boolean) {
  if (shownLength !== null) {
    title.textContent = `${stale ? 'Last regex' : 'Regex'}: ${formatCount(shownLength, 'character', 'characters')}`
    setStale(stale)
  }
}

// The regex's section and the user agent test. Returns the warning of an empty regex, or null
function showResult(query: string, options: Options) {
  const result = getEngine().compile(query, options)

  if (!result.ok) {
    return result
  }

  shownLength = result.length
  formCoverage.hidden = false
  toggleResult(true)
  markStale(false)
  updateRegex(result)
  updateAgent(result)
  updateVersions(result.ms)

  // An empty regex, said by its cause. Node, the one name the query may select with no user
  // agent, matches nothing; with `unsupported` a browser matches nothing when the query selects
  // all of its versions
  if (result.families.length === 0) {
    const withAgent = getEngine()
      .browserslist(query)
      .some(browser => !browser.startsWith('node '))
    const warning = options.unsupported && withAgent
      ? 'The query selects every version of the browsers it talks about, so the regex matches no user agent.'
      : 'The query selects no browser with a user agent, so the regex matches none.'

    addWarning(warning)

    return {
      ...result,
      warning
    }
  }

  return {
    ...result,
    warning: null
  }
}

function hideResult() {
  formCoverage.hidden = true
  toggleResult(false)
}

// One queue for every compile a press asks for. The loader shows while it waits; a compile asked
// with no delay runs after the next paint, so a ticked box and the loader show before the compile
// holds the page. A newer request replaces the waiting one
let scheduled = 0
// Whether the waiting compile comes from typing, where the others come from a press, a link or
// the address. A run of typing keeps one history entry, and says an error once, with no alert
let typing = false
// Whether the field's query failed to compile at its last compile
let failing = false
// Whether a query link asked for the waiting compile, and the compile's own last sentence. A link
// whose query the form already holds compiles nothing, so the status says that sentence again,
// and the press has an answer. Never the status's last text, which may be a copy's
let linked = false
let said: string | null = null

function say(text: string) {
  said = text
  announce(text)
}

// The loader says what the form waits for: the library until it has come, then the compile
function showLoader() {
  loader.textContent = isEngineLoaded() ? COMPILING : LOADING
  form.toggleAttribute('data-loading', true)
}

function scheduleCompile(delay: number, byTyping = false, byLink = false) {
  if (failed) {
    return
  }

  showLoader()
  waiting = true
  typing = byTyping
  linked = byLink

  const id = ++scheduled
  const run = () => {
    if (id === scheduled) {
      submitForm()
    }
  }

  if (delay) {
    setTimeout(run, delay)
  } else {
    requestAnimationFrame(() => setTimeout(run))
  }
}

/**
 * Compiles the form's query after the next paint.
 * @param byLink - Whether a query link asks for the compile.
 */
export function compileSoon(byLink = false) {
  scheduleCompile(0, false, byLink)
}

// Compiles the form's query, or waits for the library. `byTyping`: typing asked for the compile;
// `byLink`: a query link did
function updateView(byTyping = false, byLink = false) {
  scheduled++
  waiting = false
  typing = false
  linked = false

  if (failed) {
    return
  }

  if (!isEngineLoaded()) {
    showLoader()

    return
  }

  const { query: text, options } = getFormData()
  const query = normalizeQuery(text)
  const key = query + JSON.stringify(options)

  form.removeAttribute('data-loading')

  if (prev === key) {
    if (byLink && said) {
      say(said)
    }

    return
  }

  prev = key
  clearMessages()

  if (query.trim() === '') {
    failing = false
    hideResult()
    toggleHedgehog(true)
    say('Add a Browserslist query to compile a regex.')

    return
  }

  toggleHedgehog(false)

  const readsConfig = READS_CONFIG.test(query)
  const answer = readsConfig
    ? {
      ok: false,
      kind: 'browser-only',
      message: ''
    } as const
    : showResult(query, options)

  if (answer.ok) {
    failing = false
    // What the heading says, and an empty regex's warning, which no alert role reads out
    say(
      [`Regex: ${formatCount(answer.length, 'character', 'characters')}.`, answer.warning]
        .filter(Boolean)
        .join(' ')
    )

    return
  }

  const stays = shownLength !== null

  if (answer.kind === 'browser-only' || answer.message === NO_STATS) {
    failing = false
    showBrowserOnly(query, options, readsConfig ? CANT_READ_CONFIG : CANT_RUN)
    say(
      stays
        ? 'This query can’t run in the browser, so the last regex stays. Copy the CLI command to run it.'
        : 'This query can’t run in the browser. Copy the CLI command to run it.'
    )
  } else {
    // An error that typing caused takes no alert role, and the status says it once, when the
    // query stops compiling, so a screen reader doesn't cut into the typing at every pause. The
    // field still points at the error, which is read with it. An error that a press or a link
    // caused still alerts
    showError(answer.message, !byTyping)

    if (!byTyping || !failing) {
      say(
        stays
          ? 'The query doesn’t compile, so the last regex stays.'
          : 'The query doesn’t compile.'
      )
    }

    failing = true
  }

  // The last good result stays in place below
  if (stays) {
    markStale(true)
  } else {
    hideResult()
  }
}

// Whether the history's current entry is one that this run of typing wrote. The next compile from
// typing replaces it, so a run of typing keeps one entry, and Back returns to the query before
// it, never to a part of a word. A press, Back, Forward and an opened link end the run
let typedEntry = false

// The address takes the form's state through the history: a hashchange from the page's own write
// would come after a key typed while the compile holds the page, and restore the older query over
// it. A page that may not change its address, as in a sandboxed frame, throws, and keeps the state
// in the page alone
function changeUrl(query: string, options: Options, byTyping: boolean) {
  const url = new URL(location.href)

  url.hash = toParams(query, options).toString()

  if (url.hash === location.hash) {
    return
  }

  try {
    if (byTyping && typedEntry && (history.state as { typed?: boolean } | null)?.typed) {
      history.replaceState(history.state, '', url)
    } else {
      history.pushState({
        typed: byTyping
      }, '', url)
    }

    typedEntry = byTyping
  } catch {}
}

form.addEventListener('submit', (event) => {
  const byTyping = typing
  const byLink = linked
  const { query, options } = getFormData()

  event.preventDefault()
  typing = false
  changeUrl(query, options, byTyping)
  updateView(byTyping, byLink)
})

textarea.addEventListener('input', () => {
  markBlank()
  scheduleCompile(300, true)
})

form.addEventListener('change', (event) => {
  if (event.target instanceof HTMLInputElement && event.target.type === 'checkbox') {
    syncOptions()
    scheduleCompile(0)
  }
})

// A copy pressed while a compile waits copies the new result
onBeforeCopy(() => {
  if (waiting && !failed) {
    submitForm()
  }
})

// Back and Forward end a run of typing, also between two entries of one hash, such as the docs'
// button writes (Versions)
addEventListener('popstate', () => {
  typedEntry = false
})

// Back, Forward and an opened link restore the form from the hash. It compiles at once and writes
// no address, so the entries after it stay
addEventListener('hashchange', () => {
  const params = getUrlParams()

  typedEntry = false

  // A link to a docs' section, such as #options, isn't a query
  if (params === null) {
    return
  }

  const current = getFormData()

  if (toParams(params.query, params.options).toString() !== toParams(current.query, current.options).toString()) {
    setFormValues(params)
    updateView()
  }
})

// The loader is the script's, so a page whose script never runs doesn't spin forever
showLoader()

const initial = getUrlParams()

if (initial !== null) {
  setFormValues(initial)

  // An empty hash is the rest state, which opens at the page's top
  if (location.hash) {
    openAtInteractive()
  }
}

// The form's script has loaded and run; the fallback in Form.astro checks this mark
form.dataset.started = ''

// The library loads after the page has painted, then compiles the form's query
void loadEngine().then(
  () => {
    setupAgent()
    syncOptions()
    updateView()
    endStart()
  },
  () => {
    failed = true
    form.removeAttribute('data-loading')
    endStart()
    // The alert says it; the status stays quiet, so it isn't said twice
    addError('The page didn’t fully load, so queries can’t compile. Check the connection, then reload the page.')
  }
)
