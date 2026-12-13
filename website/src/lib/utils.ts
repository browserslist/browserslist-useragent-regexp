const numberFormat = new Intl.NumberFormat('en-US')

/**
 * Calls the callback once the calls stop for the delay.
 * @param callback - The function to call.
 * @param delay - The pause, in milliseconds.
 * @returns The debounced function.
 */
export function debounce(callback: () => void, delay: number) {
  let timeout: ReturnType<typeof setTimeout> | undefined

  return () => {
    clearTimeout(timeout)
    timeout = setTimeout(callback, delay)
  }
}

/**
 * Decodes a hash's text, or keeps it as it is where a bare `%` can't be decoded, as
 * URLSearchParams reads it: `#q=>5%` holds the query `>5%`.
 * @param text - The encoded text.
 * @returns The decoded text.
 */
export function safeDecode(text: string) {
  try {
    return decodeURIComponent(text)
  } catch {
    return text
  }
}

/**
 * Creates an element.
 * @param tag - The tag's name.
 * @param classes - The element's classes.
 * @param text - The element's text.
 * @returns The element.
 */
export function createTag<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  classes: string[] = [],
  text?: string
) {
  const element = document.createElement(tag)

  element.classList.add(...classes)

  if (text) {
    element.textContent = text
  }

  return element
}

/**
 * A count with its noun: “1 character”, “1,204 characters”.
 * @param count - The count.
 * @param one - The noun for one.
 * @param many - The noun for many.
 * @returns The count's words.
 */
export function formatCount(count: number, one: string, many: string) {
  return `${numberFormat.format(count)} ${count === 1 ? one : many}`
}

/**
 * A number with its group separators.
 * @param number - The number.
 * @returns The number's words.
 */
export function formatNumber(number: number) {
  return numberFormat.format(number)
}

/**
 * Finds the element the page's markup holds.
 * @param selector - The element's selector.
 * @param root - Where to look, the page by default.
 * @returns The element.
 */
export function find<T extends Element = HTMLElement>(selector: string, root: ParentNode = document) {
  const element = root.querySelector<T>(selector)

  if (!element) {
    throw new Error(`The page has no ${selector}`)
  }

  return element
}

/**
 * Clones what a template holds. The page renders the markup a script adds, so the classes come
 * from the components' stylesheets, which the page already has: a script that imported one would
 * bring it a second time.
 * @param template - The template.
 * @returns A copy of its first element.
 */
export function cloneTemplate<T extends Element = HTMLElement>(template: HTMLTemplateElement) {
  const element = document.importNode(template.content, true).querySelector<T>('*')

  if (!element) {
    throw new Error(`The template ${template.dataset.id ?? ''} is empty`)
  }

  return element
}
