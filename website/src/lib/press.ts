/**
 * Calls back on an element's click with the kind of pointer that pressed it, or null for a press
 * with none: a key's or a screen reader's. The kind is read from the press itself, as Firefox
 * gives a key's click on a link a detail of 1.
 * @param element - The element.
 * @param callback - What a click runs.
 */
export function onPress(element: HTMLElement, callback: (event: MouseEvent, pointer: string | null) => void) {
  let pointer: string | null = null

  element.addEventListener('pointerdown', (event) => {
    pointer = event.pointerType
  })
  element.addEventListener('keydown', () => {
    pointer = null
  })
  element.addEventListener('click', (event) => {
    const pressedBy = pointer

    pointer = null
    callback(event, pressedBy)
  })
}
