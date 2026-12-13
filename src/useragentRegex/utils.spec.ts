import {
  describe,
  it,
  expect
} from 'vitest'
import type {
  Semver,
  SemverCompareOptions
} from '../semver/index.js'
import { getRegexesForBrowsers } from '../useragent/index.js'
import { applyVersionsToRegexes } from '../versions/index.js'
import {
  compileRegex,
  compileRegexes
} from './utils.js'

const desktop = (version: number) => `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${version}.0.0.0 Safari/537.36`
const mobile = (version: number) => `Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${version}.0.0.0 Mobile Safari/537.36`

function getVersionedRegexes(versions: Record<string, number[]>, options: SemverCompareOptions = {}) {
  const browsers = new Map(
    Object.entries(versions).map(([family, majors]) => [
      family,
      majors.map<Semver>(major => [
        major,
        0,
        0
      ])
    ])
  )

  return applyVersionsToRegexes(getRegexesForBrowsers(browsers, options), options)
}

describe('UserAgentRegex', () => {
  describe('utils', () => {
    describe('compileRegexes', () => {
      it('should keep a regex for every browser', () => {
        const regexes = compileRegexes(getVersionedRegexes({
          chrome: [157, 158],
          and_chr: [158]
        }))

        expect(regexes.map(({ family }) => family)).toEqual(['chrome', 'and_chr'])
      })

      it('should not tell the compare options', () => {
        const [regex] = compileRegexes(getVersionedRegexes({
          chrome: [158]
        }))

        expect(regex).not.toHaveProperty('compareOptions')
      })
    })

    describe('compileRegex', () => {
      const compile = (versions: Record<string, number[]>, options?: SemverCompareOptions) => compileRegex(
        getVersionedRegexes(versions, options)
      )

      it('should remove a regex which another one covers', () => {
        expect(compile({
          chrome: [157, 158],
          and_chr: [158],
          firefox: [160, 161],
          and_ff: [161]
        })).toEqual(compile({
          chrome: [157, 158],
          firefox: [160, 161]
        }))
      })

      it('should keep a regex with versions which the other one does not have', () => {
        const regex = compile({
          chrome: [150],
          and_chr: [150, 158]
        })

        expect(regex.test(mobile(158))).toBe(true)
        expect(regex.test(desktop(158))).toBe(false)
      })

      it('should keep a regex when there is no other one', () => {
        const regex = compile({
          and_chr: [158]
        })

        expect(regex.test(mobile(158))).toBe(true)
        expect(regex.test(desktop(158))).toBe(false)
      })

      describe('allowHigherVersions', () => {
        const options = {
          allowHigherVersions: true
        }

        it('should remove a regex when the other one is open from a lower version', () => {
          expect(compile({
            chrome: [150],
            and_chr: [158]
          }, options)).toEqual(compile({
            chrome: [150]
          }, options))
        })

        it('should keep a regex when the other one is open from a higher version', () => {
          const regex = compile({
            chrome: [158],
            and_chr: [150]
          }, options)

          expect(regex.test(mobile(150))).toBe(true)
          expect(regex.test(desktop(150))).toBe(false)
        })
      })

      describe('allowVersionsGap', () => {
        const options = {
          allowHigherVersions: true,
          allowVersionsGap: true
        }

        it('should remove a regex when the other one has all its versions', () => {
          expect(compile({
            chrome: [109, 158],
            and_chr: [109, 158]
          }, options)).toEqual(compile({
            chrome: [109, 158]
          }, options))
        })

        it('should keep a regex open from a version lower than the newest one of the other regex', () => {
          const regex = compile({
            chrome: [109, 158],
            and_chr: [109]
          }, options)

          expect(regex.test(mobile(120))).toBe(true)
          expect(regex.test(desktop(120))).toBe(false)
        })
      })

      it('should keep a regex when versions are compared on different parts', () => {
        const [chrome] = getVersionedRegexes({
          chrome: [158]
        }, {
          ignorePatch: false
        })
        const [androidChrome] = getVersionedRegexes({
          and_chr: [158]
        }, {
          ignoreMinor: true
        })
        const regex = compileRegex([chrome, androidChrome])

        expect(regex.test(mobile(158).replace('158.0.0.0', '158.1.0.0'))).toBe(true)
        expect(regex.test(desktop(158).replace('158.0.0.0', '158.1.0.0'))).toBe(false)
      })

      it('should keep a regex which only has the other one among its alternatives', () => {
        const [chrome] = getVersionedRegexes({
          chrome: [158]
        })
        const [other] = applyVersionsToRegexes([
          {
            family: 'other',
            regex: /Other|Chrom(ium|e)\/(\d+)\.(\d+)(\.(\d+)|)/,
            requestVersions: [[158, 0, 0]],
            matchedVersions: [[158, 0, 0]]
          }
        ], {})

        expect(compileRegex([chrome, other]).test('Other')).toBe(true)
      })
    })
  })
})
