function visitElements(node, callback) {
  const { children } = node

  if (!Array.isArray(children)) {
    return
  }

  for (const child of children) {
    if (child.type === 'element') {
      callback(child, node)
    }

    visitElements(child, callback)
  }
}

function getText(node) {
  return node.type === 'text'
    ? node.value
    : (node.children ?? []).map(getText).join('')
}

/**
 * The docs' markup as the site's components take it:
 * - Inline code that is a CLI flag, such as `--unsupported`, never breaks, so “--” doesn't stand
 *   alone at a line's end.
 * - A fenced block hands its text and its language to CodeBlock, which highlights it.
 * @returns The rehype transformer.
 */
export function rehypeDocs() {
  return (tree) => {
    visitElements(tree, (node, parent) => {
      const { properties } = node

      if (node.tagName === 'code' && parent.tagName !== 'pre' && getText(node).startsWith('-')) {
        properties.dataNowrap = ''
      }

      if (node.tagName === 'pre') {
        const [code] = node.children

        properties.code = getText(code)
        properties.lang = code.properties.className[0].replace('language-', '')
        node.children = []
      }
    })
  }
}
