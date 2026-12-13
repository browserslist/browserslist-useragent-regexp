/**
 * The code blocks' switches: a choice in one sets every switch of its name, and stays for the
 * next visit. Without the script each switch works on its own.
 */
export {}

const groups = [...document.querySelectorAll<HTMLFieldSetElement>('[data-code-switch]')]

function getKey(name: string) {
  return `code-switch:${name}`
}

// A tool the switch doesn't have, as one kept by an older page, changes nothing
function choose(name: string, tool: string | null) {
  for (const group of groups) {
    if (group.dataset.codeSwitch === name) {
      for (const radio of group.querySelectorAll('input')) {
        if (radio.value === tool) {
          radio.checked = true
        }
      }
    }
  }
}

for (const group of groups) {
  const name = group.dataset.codeSwitch ?? ''

  // A browser that refuses storage throws, and the page opens with the first tool
  try {
    choose(name, localStorage.getItem(getKey(name)))
  } catch {}

  group.addEventListener('change', (event) => {
    const { value } = event.target as HTMLInputElement

    choose(name, value)

    try {
      localStorage.setItem(getKey(name), value)
    } catch {}
  })
}
