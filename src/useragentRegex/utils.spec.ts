import {
  describe,
  it,
  expect
} from 'vitest'
import type { BrowserVersionedRegex } from '../useragent/types.js'
import { parseRegex } from '../regex/index.js'
import { compileRegex } from './utils.js'

/**
 * Create compiled regex info for tests.
 * @param regex - Regex.
 * @returns Compiled regex info.
 */
function versionedRegex(regex: RegExp): BrowserVersionedRegex {
  return {
    family: 'chrome',
    regex,
    sourceRegex: regex,
    regexAst: parseRegex(regex),
    requestVersions: [],
    matchedVersions: []
  }
}

describe('UserAgentRegex', () => {
  describe('utils', () => {
    describe('compileRegex', () => {
      it('should keep flags of regexes', () => {
        expect(
          compileRegex([versionedRegex(/chrome/i), versionedRegex(/safari/i)])
        ).toEqual(
          /chrome|safari/i
        )
      })

      it('should throw error when regexes have different flags', () => {
        expect(
          () => compileRegex([versionedRegex(/chrome/i), versionedRegex(/safari/)])
        ).toThrow(
          'Regexes with different flags can\'t be compiled to one regex: `i` and ``'
        )
      })
    })
  })
})
