import type { BrowserVersionedRegex } from '../useragent/types.js'
import {
  CapturingGroupNode,
  AstRegExpNode,
  DisjunctionCapturingGroupNode,
  optimizeRegex,
  toRegex
} from '../regex/index.js'

/**
 * Compile regexes.
 * @param regexes - Objects with info about compiled regexes.
 * @returns Objects with info about compiled regexes.
 */
export function compileRegexes(regexes: BrowserVersionedRegex[]) {
  return regexes.map<BrowserVersionedRegex>(({
    regexAst,
    ...regex
  }) => {
    const optimizedRegexAst = optimizeRegex(regexAst)

    return {
      ...regex,
      regexAst: optimizedRegexAst,
      regex: toRegex(optimizedRegexAst)
    }
  })
}

/**
 * Compile regex.
 * @param regexes - Objects with info about compiled regexes.
 * @returns Compiled common regex.
 */
export function compileRegex(regexes: BrowserVersionedRegex[]) {
  const flags = regexes[0]?.regexAst.flags ?? ''
  const partsRegexes = regexes.map(({ regexAst }) => {
    // Flags apply to the whole regex, so parts can't have their own
    if (regexAst.flags !== flags) {
      throw new Error(`Regexes with different flags can't be compiled to one regex: \`${flags}\` and \`${regexAst.flags}\``)
    }

    return CapturingGroupNode(regexAst.body)
  })
  const regexAst = optimizeRegex(
    AstRegExpNode(
      DisjunctionCapturingGroupNode(partsRegexes),
      flags
    )
  )

  return toRegex(regexAst)
}
