import type { BrowserVersionedRegex } from '../useragent/types.js'
import {
  type Semver,
  compareSemvers
} from '../semver/index.js'
import { getOpenVersion } from '../useragent/index.js'
import {
  CapturingGroupNode,
  AstRegExpNode,
  DisjunctionCapturingGroupNode,
  optimizeRegex,
  parseRegex,
  trimRegexMatch,
  toRegex,
  toString
} from '../regex/index.js'

/**
 * Get sources of the regex nodes which match one after another.
 * @param regex - Target regex.
 * @returns Sources of the nodes.
 */
function getNodesSources(regex: RegExp) {
  const { body } = parseRegex(regex)
  const nodes = body?.type === 'Alternative'
    ? body.expressions
    : [body]

  return nodes.map(toString)
}

/**
 * Check whether the regex is the other one with something before it,
 * like `Android.{1,300}Firefox\/(\d+)` and `Firefox\/(\d+)`.
 * @param regex - Regex to check.
 * @param otherRegex - Regex to find at the end.
 * @returns Ends with the other regex or not.
 */
function endsWithRegex(regex: RegExp, otherRegex: RegExp) {
  if (regex.source === otherRegex.source || !regex.source.endsWith(otherRegex.source)) {
    return false
  }

  const otherSources = getNodesSources(otherRegex)
  const sources = getNodesSources(regex).slice(-otherSources.length)

  return sources.join() === otherSources.join()
}

/**
 * Check whether a versioned regex matches all versions which the other one matches.
 * @param regex - Info about the regex.
 * @param otherRegex - Info about the regex with versions to check.
 * @returns Matches all these versions or not.
 */
function hasAllVersions(regex: BrowserVersionedRegex, otherRegex: BrowserVersionedRegex) {
  const {
    matchedVersions,
    maxVersion,
    compareOptions
  } = regex
  const {
    matchedVersions: otherVersions,
    compareOptions: otherCompareOptions
  } = otherRegex

  // Versions compared on different parts can't be compared with each other
  if (!compareOptions || !otherCompareOptions
    || compareOptions.ignoreMinor !== otherCompareOptions.ignoreMinor
    || compareOptions.ignorePatch !== otherCompareOptions.ignorePatch
    || compareOptions.allowZeroSubversions !== otherCompareOptions.allowZeroSubversions
  ) {
    return false
  }

  const isOpen = compareOptions.allowHigherVersions && !maxVersion
  const openVersion = isOpen && getOpenVersion(matchedVersions, compareOptions)
  const isHigher = (version: Semver) => openVersion && compareSemvers(version, openVersion, compareOptions)

  // The other regex matches all versions higher than its open one
  if (otherCompareOptions.allowHigherVersions
    && !isHigher(getOpenVersion(otherVersions, otherCompareOptions))
  ) {
    return false
  }

  return otherVersions.every(version => isHigher(version) || matchedVersions.some(
    matchedVersion => compareSemvers(version, matchedVersion, {
      ...compareOptions,
      allowHigherVersions: false
    })
  ))
}

/**
 * Remove regexes which match only what another regex matches too: `Firefox\/161` matches
 * all user agents which `Android.{1,300}Firefox\/161` matches.
 * @param regexes - Objects with info about regexes.
 * @returns Objects with info about regexes which are not covered by others.
 */
function removeCoveredRegexes(regexes: BrowserVersionedRegex[]) {
  return regexes.filter(regex => !regexes.some(
    otherRegex => endsWithRegex(regex.sourceRegex, otherRegex.sourceRegex)
      && hasAllVersions(otherRegex, regex)
  ))
}

/**
 * Compile regexes.
 * @param regexes - Objects with info about compiled regexes.
 * @returns Objects with info about compiled regexes.
 */
export function compileRegexes(regexes: BrowserVersionedRegex[]) {
  return regexes.map<BrowserVersionedRegex>(({
    regexAst,
    // Needed only to join regexes
    compareOptions,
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
  const partsRegexes = removeCoveredRegexes(regexes).map(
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
