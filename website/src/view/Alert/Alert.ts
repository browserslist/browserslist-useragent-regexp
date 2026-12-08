// The message is escaped first, as it quotes the query a person or a link typed
function escape(text: string) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

// Each `quoted` word in bold
function bold(html: string) {
  return html.replace(/`([^`]+)`/g, '<strong>$1</strong>')
}

// The library's two messages that quote a query, matched whole, so the query is bold whatever
// backticks it holds itself
const QUOTES_QUERY = [/^(Unknown browser query )`([\s\S]*)`(\. Maybe[\s\S]*)$/, /^(Write any browsers query \(for instance, `defaults`\) before )`([\s\S]*)`()$/]

function formatText(text: string) {
  const html = escape(text)
  const quote = QUOTES_QUERY.map(pattern => pattern.exec(html)).find(Boolean)

  return quote
    ? `${bold(quote[1] ?? '')}<strong>${quote[2] ?? ''}</strong>${bold(quote[3] ?? '')}`
    : bold(html)
}

/**
 * Writes an alert's words before what it already holds: Form.astro's templates draw the alerts.
 * @param element - The alert, or a warning's description.
 * @param message - The words; `quoted` parts stand in bold.
 */
export function writeAlert(element: Element, message: string) {
  element.insertAdjacentHTML('afterbegin', formatText(message))
}
