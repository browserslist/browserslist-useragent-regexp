import type { BrowserVersionedRegex } from '../useragent/types.js'
import {
  CapturingGroupNode,
  AstRegExpNode,
  DisjunctionCapturingGroupNode,
  optimizeRegex,
  trimRegexMatch,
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
    const optimizedRegexAst = optimizeRegex(trimRegexMatch(regexAst))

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
  const partsRegexes = regexes.map(
    ({ regexAst }) => CapturingGroupNode(regexAst.body)
  )
  const regexAst = optimizeRegex(
    trimRegexMatch(
      AstRegExpNode(
        DisjunctionCapturingGroupNode(partsRegexes)
      )
    )
  )

  return toRegex(regexAst)
}
