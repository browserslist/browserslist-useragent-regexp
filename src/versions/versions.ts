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
  Semver,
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
  replaceNumberPatterns,
  rangedSemverToRegex,
  toOptionalGroup,
  requireNonZeroVersionParts,
  boundVersionEnd
} from './utils.js'

/**
 * Split the newest version off the newest range, so higher versions match only above it:
 * 14.1 and 15.1 make one range, `[[14, 15], 1, 0]`, but 15.0 between them isn't requested.
 * @param versions - Ranged semvers, sorted.
 * @returns Ranged semvers with the newest version as the last one.
 */
function splitNewestVersion(versions: RangedSemver[]) {
  const newestRange = versions[versions.length - 1]
  const rangeIndex = newestRange.findIndex(part => Array.isArray(part))

  if (rangeIndex === -1) {
    return versions
  }

  const [from, to] = newestRange[rangeIndex] as [number, number]
  const rest = newestRange.slice() as RangedSemver
  const newest = newestRange.slice() as RangedSemver

  rest[rangeIndex] = to - 1 === from
    ? from
    : [from, to - 1]
  newest[rangeIndex] = to

  return [
    ...versions.slice(0, -1),
    rest,
    newest
  ]
}

/**
 * Apply ranged sevmers to the regex.
 * @param regex - Target regex.
 * @param versions - Ranged semvers.
 * @param options - Semver compare options.
 * @param maxVersion - The highest version of the regex, higher versions match only up to it.
 * @returns Regex with given versions.
 */
export function applyVersionsToRegex(
  regex: string | RegExp | AstRegExp,
  versions: RangedSemver[],
  options: SemverCompareOptions,
  maxVersion?: Semver
): AstRegExp
export function applyVersionsToRegex<T extends AstNode>(
  regex: T,
  versions: RangedSemver[],
  options: SemverCompareOptions,
  maxVersion?: Semver
): T

export function applyVersionsToRegex(
  regex: string | RegExp | AstNode,
  versions: RangedSemver[],
  options: SemverCompareOptions,
  maxVersion?: Semver
) {
  const {
    allowHigherVersions,
    allowVersionsGap
  } = options
  const regexAst = parseRegex(regex)
  const finalVersions = !allowHigherVersions || !versions.length
    ? versions
    : allowVersionsGap
      ? splitNewestVersion(versions)
      : [versions[0]]
  const lastVersionIndex = finalVersions.length - 1
  const maxRequiredPartsCount = finalVersions.reduce(
    (maxRequiredPartsCount, version) => Math.max(
      maxRequiredPartsCount,
      getRequiredSemverPartsCount(version, options)
    ),
    1
  )
  const numberPatternsPart = getNumberPatternsPart(regexAst, maxRequiredPartsCount)
  const topExpressions = regexAst.type !== 'RegExp'
    ? []
    : regexAst.body?.type === 'Alternative'
      ? regexAst.body.expressions
      : [regexAst.body]
  const versionIndex = topExpressions.indexOf(numberPatternsPart[0])
  // Version at the end of regex needs a bound, so it is not a prefix of other version
  const isVersionAtEnd = versionIndex !== -1 && topExpressions
    .slice(versionIndex + numberPatternsPart.length)
    .every(node => toOptionalGroup(node))
  const bounds: VersionBound[] = []
  const alternatives = finalVersions.flatMap(
    (version, i) => {
      // Only the newest version is open to higher versions, so the gaps between requested versions stay unmatched
      const isOpen = allowHigherVersions && i === lastVersionIndex

      return rangedSemverToRegex(version, {
        ...options,
        allowHigherVersions: isOpen
      }, maxVersion).map((parts) => {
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
          nodePath.replace(versionsPart)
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
    compareOptions,
    ...other
  }) => {
    let regexAst = parseRegex(sourceRegex)

    if (!version) {
      regexAst = applyVersionsToRegex(
        regexAst,
        versionsListToRanges(matchedVersions),
        {
          ...options,
          ...compareOptions
        },
        maxVersion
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
