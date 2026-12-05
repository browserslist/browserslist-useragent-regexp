import type { SemverCompareOptions } from '../semver/index.js'
import {
  getRegexesForBrowsers,
  excludeSelectedVersions
} from '../useragent/index.js'
import {
  getBrowsersList,
  mergeBrowserVersions
} from '../browsers/index.js'
import { applyVersionsToRegexes } from '../versions/index.js'
import type { UserAgentRegexOptions } from './types.js'
import {
  compileRegexes,
  compileRegex
} from './utils.js'

export const defaultOptions = {
  ignoreMinor: false,
  ignorePatch: true,
  allowZeroSubversions: false,
  allowHigherVersions: false,
  allowVersionsGap: false
} as const satisfies Required<SemverCompareOptions>

/**
 * Get source regexes objects from browserslist query.
 * @param options - Browserslist and semver compare options.
 * @returns Source regexes objects.
 */
export function getPreUserAgentRegexes(options: UserAgentRegexOptions = {}) {
  const finalOptions = {
    ...defaultOptions,
    ...options
  }

  // Versions higher than unsupported ones are supported, so they must not match
  if (finalOptions.unsupported) {
    finalOptions.allowHigherVersions = false
  }

  const browsersList = getBrowsersList(finalOptions)
  const mergedBrowsers = mergeBrowserVersions(browsersList)
  let sourceRegexes = getRegexesForBrowsers(mergedBrowsers, finalOptions)

  // Ignored version parts must not make unsupported versions equal to selected ones
  if (finalOptions.unsupported) {
    sourceRegexes = excludeSelectedVersions(
      sourceRegexes,
      mergeBrowserVersions(getBrowsersList({
        ...finalOptions,
        unsupported: false
      })),
      finalOptions
    )
  }

  const versionedRegexes = applyVersionsToRegexes(sourceRegexes, finalOptions)

  return versionedRegexes
}

/**
 * Compile browserslist query to regexes.
 * @param options - Browserslist and semver compare options.
 * @returns Objects with info about compiled regexes.
 */
export function getUserAgentRegexes(options: UserAgentRegexOptions = {}) {
  return compileRegexes(
    getPreUserAgentRegexes(options)
  )
}

/**
 * Compile browserslist query to regex.
 * @param options - Browserslist and semver compare options.
 * @returns Compiled regex.
 */
export function getUserAgentRegex(options: UserAgentRegexOptions = {}) {
  return compileRegex(
    getPreUserAgentRegexes(options)
  )
}
