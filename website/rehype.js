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
 * The docs' markup as the design system's Docs styles it: inline code that is a CLI flag, such as
 * `--unsupported`, never breaks, so “--” doesn't stand alone at a line's end.
 * @returns The rehype transformer.
 */
export function rehypeDocs() {
  return (tree) => {
    visitElements(tree, (node, parent) => {
      const { properties } = node

      if (node.tagName === 'code' && parent.tagName !== 'pre' && getText(node).startsWith('-')) {
        properties.dataNowrap = ''
      }
    })
  }
}
