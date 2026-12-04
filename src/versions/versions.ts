import type {
  AstRegExp,
  AstNode
} from 'regexp-tree/ast'
import RegexpTree from 'regexp-tree'
import type {
  BrowserRegex,
  BrowserVersionedRegex
} from '../useragent/types.js'
import type {
  RangedSemver,
  SemverCompareOptions
} from '../semver/index.js'
import { clone } from '../utils/index.js'
import { getRequiredSemverPartsCount } from '../semver/index.js'
import { versionsListToRanges } from '../browsers/index.js'
import {
  AlternativeNode,
  DisjunctionCapturingGroupNode,
  parseRegex,
  visitors
} from '../regex/index.js'
import {
  type VersionBound,
  NotDigitOrEndNode,
  getNumberPatternsPart,
  groupQuantifiedNode,
  replaceNumberPatterns,
  rangedSemverToRegex,
  nestOptionalVersionParts,
  liftNumberPatternsPart,
  toOptionalGroup,
  requireNonZeroVersionParts,
  boundVersionEnd
} from './utils.js'

/**
 * Apply ranged sevmers to the regex.
 * @param regex - Target regex.
 * @param versions - Ranged semvers.
 * @param options - Semver compare options.
 * @returns Regex with given versions.
 */
export function applyVersionsToRegex(
  regex: string | RegExp | AstRegExp,
  versions: RangedSemver[],
  options: SemverCompareOptions
): AstRegExp
export function applyVersionsToRegex<T extends AstNode>(
  regex: T,
  versions: RangedSemver[],
  options: SemverCompareOptions
): T

export function applyVersionsToRegex(
  regex: string | RegExp | AstNode,
  versions: RangedSemver[],
  options: SemverCompareOptions
) {
  const {
    allowHigherVersions,
    allowVersionsGap
  } = options
  const regexAst = parseRegex(regex)
  const finalVersions = allowHigherVersions && !allowVersionsGap && versions.length
    ? [versions[0]]
    : versions
  const lastVersionIndex = finalVersions.length - 1
  const maxRequiredPartsCount = finalVersions.reduce(
    (maxRequiredPartsCount, version) => Math.max(
      maxRequiredPartsCount,
      getRequiredSemverPartsCount(version, options)
    ),
    1
  )

  nestOptionalVersionParts(regexAst)

  const topExpressions = regexAst.type !== 'RegExp'
    ? []
    : regexAst.body?.type === 'Alternative'
      ? regexAst.body.expressions
      : [regexAst.body]
  const numberPatternsPart = liftNumberPatternsPart(
    getNumberPatternsPart(regexAst, maxRequiredPartsCount),
    topExpressions
  )
  const versionIndex = topExpressions.indexOf(numberPatternsPart[0])
  // Version at the end of regex needs a bound, so it is not a prefix of other version
  const isVersionAtEnd = versionIndex !== -1 && topExpressions
    .slice(versionIndex + numberPatternsPart.length)
    .every(node => toOptionalGroup(node))
  const bounds: VersionBound[] = []
  const alternatives = finalVersions.flatMap(
    (version, i) => {
      // Only the newest range is open to higher versions, so the gaps between ranges stay unmatched
      const isOpen = allowHigherVersions && i === lastVersionIndex

      return rangedSemverToRegex(version, {
        ...options,
        allowHigherVersions: isOpen
      }).map((parts) => {
        const versionParts = parts.slice(0, maxRequiredPartsCount)
        const alternative = replaceNumberPatterns(
          AlternativeNode(clone(numberPatternsPart)),
          parts,
          maxRequiredPartsCount
        )
        const expressions = alternative.type === 'Alternative' && !versionParts.includes(alternative)
          ? alternative.expressions
          : [alternative]

        requireNonZeroVersionParts(expressions, versionParts)
        bounds.push(
          isVersionAtEnd
            ? boundVersionEnd(expressions, versionParts, isOpen)
            : 'unbounded'
        )

        return expressions
      })
    }
  )
  // Terminator can follow all versions, if others are bounded with or without it
  const hasCommonTerminator = bounds.includes('terminator')
    && bounds.every(bound => bound === 'terminator' || bound === 'open')
  const versionsPart = DisjunctionCapturingGroupNode(
    alternatives.map((expressions, i) => AlternativeNode(
      expressions,
      !hasCommonTerminator && bounds[i] === 'terminator'
        ? NotDigitOrEndNode()
        : []
    ))
  )

  if (isVersionAtEnd && regexAst.type === 'RegExp') {
    // Optional parts after the version don't matter at the end
    topExpressions.splice(
      versionIndex,
      topExpressions.length,
      versionsPart,
      ...hasCommonTerminator
        ? [NotDigitOrEndNode()]
        : []
    )
    regexAst.body = AlternativeNode(topExpressions)

    return regexAst
  }

  RegexpTree.traverse(regexAst, visitors({
    every(nodePath) {
      if (!numberPatternsPart.length) {
        return false
      }

      if (nodePath.node === numberPatternsPart[0]) {
        if (numberPatternsPart.length === 1) {
          nodePath.replace(groupQuantifiedNode(nodePath.parent, versionsPart))
        } else {
          nodePath.remove()
        }

        numberPatternsPart.shift()
      }

      return true
    }
  }))

  return regexAst
}

/**
 * Apply browser versions to info objects.
 * @param browserRegexes - Objects with requested browser version and regex.
 * @param options - Semver compare options.
 * @returns Objects with requested browser version and regex special for this version.
 */
export function applyVersionsToRegexes(
  browserRegexes: BrowserRegex[],
  options: SemverCompareOptions
): BrowserVersionedRegex[] {
  return browserRegexes.map(({
    regex: sourceRegex,
    version,
    maxVersion,
    matchedVersions,
    ...other
  }) => {
    let regexAst = parseRegex(sourceRegex)

    if (!version) {
      regexAst = applyVersionsToRegex(
        regexAst,
        versionsListToRanges(matchedVersions),
        {
          ...options,
          allowHigherVersions: !maxVersion && options.allowHigherVersions
        }
      )
    }

    return {
      regex: null,
      sourceRegex,
      regexAst,
      version,
      maxVersion,
      matchedVersions,
      ...other
    }
  })
}
