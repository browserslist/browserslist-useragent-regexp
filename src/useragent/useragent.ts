import { regexes } from 'ua-regexes-lite'
import type {
  Semver,
  SemverCompareOptions
} from '../semver/index.js'
import type { BrowsersVersions } from '../browsers/types.js'
import {
  getRequiredSemverPartsCount,
  compareSemvers
} from '../semver/index.js'
import type { BrowserRegex } from './types.js'
import { findMatchedVersions } from './utils.js'

/**
 * Get the version from which higher versions of a browser match.
 * @param requestVersions - Requested versions of the browser, sorted.
 * @param options - Semver compare options.
 * @returns The lowest requested version, or the newest one with `allowVersionsGap`.
 */
function getOpenVersion(requestVersions: Semver[], options: SemverCompareOptions) {
  return options.allowVersionsGap
    ? requestVersions[requestVersions.length - 1]
    : requestVersions[0]
}

/**
 * Get useragent regexes for given browsers.
 * @param browsers - Browsers.
 * @param options - Semver compare options.
 * @param targetRegexes - Override default regexes.
 * @returns User agent regexes.
 */
export function getRegexesForBrowsers(browsers: BrowsersVersions, options: SemverCompareOptions, targetRegexes = regexes) {
  const result: BrowserRegex[] = []
  let prevFamily = ''
  let prevRegexIsGlobal = false

  targetRegexes.forEach((regex) => {
    const requestVersions = browsers.get(regex.family)

    if (!requestVersions) {
      return
    }

    let {
      version,
      minVersion,
      maxVersion
    } = regex

    if (version) {
      minVersion = version
      maxVersion = version
    }

    let matchedVersions = findMatchedVersions(minVersion, maxVersion, requestVersions, options)
    let compareOptions: SemverCompareOptions | undefined

    // Higher versions of a browser match in all its regexes, which have them
    if (options.allowHigherVersions) {
      const openVersion = getOpenVersion(requestVersions, options)

      if (minVersion && !compareSemvers(openVersion, minVersion, options)) {
        // All versions of the regex are higher
        matchedVersions = [minVersion]
      } else if (!findMatchedVersions(minVersion, maxVersion, [openVersion], options).length) {
        // Versions of the regex are lower, so only the requested ones match
        compareOptions = {
          allowHigherVersions: false
        }
      }
    }

    if (matchedVersions.length) {
      // regex contains global patch
      if (prevFamily === regex.family && prevRegexIsGlobal) {
        version = undefined
        minVersion = undefined
        maxVersion = undefined
        matchedVersions = requestVersions
        compareOptions = undefined
        result.pop()
      }

      result.push({
        ...regex,
        version,
        minVersion,
        maxVersion,
        requestVersions,
        matchedVersions,
        ...compareOptions && {
          compareOptions
        }
      })
    }

    prevRegexIsGlobal = !version && !minVersion && !maxVersion
    prevFamily = regex.family
  })

  return result
}

/**
 * Compare unsupported versions on the parts which options ignore, where without these parts they equal selected versions,
 * so the regexes don't match selected versions: with `ignorePatch`, unsupported Android 4.4.3 is compared on the patch,
 * since Android 4.4 is selected.
 * @param browserRegexes - Objects with unsupported browser versions and regex.
 * @param selectedBrowsers - Browser versions which the query selects.
 * @param options - Semver compare options.
 * @returns Objects with unsupported browser versions and regex, the versions compared on more parts in objects of their own.
 */
export function excludeSelectedVersions(
  browserRegexes: BrowserRegex[],
  selectedBrowsers: BrowsersVersions,
  options: SemverCompareOptions
) {
  return browserRegexes.flatMap((browserRegex) => {
    const selectedVersions = selectedBrowsers.get(browserRegex.family)

    if (browserRegex.version || !selectedVersions) {
      return [browserRegex]
    }

    // Versions by the count of parts to compare, zero when options already compare enough parts
    const versionsByPartsCount: Semver[][] = [
      [],
      [],
      [],
      []
    ]

    browserRegex.matchedVersions.forEach((version) => {
      const isEqualToSelected = (partsCount: number) => selectedVersions.some(
        selected => selected.slice(0, partsCount).every((part, i) => part === version[i])
      )
      const requiredPartsCount = getRequiredSemverPartsCount(version, options)
      let partsCount = requiredPartsCount

      while (partsCount < 3 && isEqualToSelected(partsCount)) {
        partsCount++
      }

      versionsByPartsCount[partsCount === requiredPartsCount ? 0 : partsCount].push(version)
    })

    return versionsByPartsCount.flatMap((versions, partsCount): BrowserRegex[] => (
      versions.length
        ? [
          {
            ...browserRegex,
            matchedVersions: versions,
            ...partsCount && {
              compareOptions: {
                ignoreMinor: false,
                ignorePatch: partsCount < 3,
                allowZeroSubversions: false
              }
            }
          }
        ]
        : []
    ))
  })
}
