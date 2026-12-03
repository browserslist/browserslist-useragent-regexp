import {
  describe,
  it,
  expect
} from 'vitest'
import type { Browser } from './types.js'
import {
  parseBrowsersList,
  getBrowsersList
} from './browserslist.js'

function hasVersion(browsers: Browser[], family: string, major: number) {
  return browsers.some(browser => browser.family === family && browser.version[0] === major)
}

describe('Browsers', () => {
  describe('browserslist', () => {
    describe('parseBrowsersList', () => {
      it('should correct parse browsers list', () => {
        const browsersList = [
          'ie 10',
          'chrome 11.12',
          'opera 13.14.15',
          'ios_saf 14.2-14.4',
          'android 4.4.2-4.4.4'
        ]
        const browsers = [
          {
            family: 'ie',
            version: [
              10,
              0,
              0
            ]
          },
          {
            family: 'chrome',
            version: [
              11,
              12,
              0
            ]
          },
          {
            family: 'opera',
            version: [
              13,
              14,
              15
            ]
          },
          {
            family: 'ios_saf',
            version: [
              14,
              2,
              0
            ]
          },
          {
            family: 'ios_saf',
            version: [
              14,
              3,
              0
            ]
          },
          {
            family: 'ios_saf',
            version: [
              14,
              4,
              0
            ]
          },
          {
            family: 'android',
            version: [
              4,
              4,
              2
            ]
          },
          {
            family: 'android',
            version: [
              4,
              4,
              3
            ]
          },
          {
            family: 'android',
            version: [
              4,
              4,
              4
            ]
          }
        ]

        expect(
          parseBrowsersList(browsersList)
        ).toEqual(
          browsers
        )
      })
    })

    describe('getBrowsersList', () => {
      describe('unsupported', () => {
        it('should return versions the query does not select for the browsers it names', () => {
          const browsers = getBrowsersList({
            browsers: ['chrome >= 85', 'not ie <= 11'],
            unsupported: true
          })

          expect(hasVersion(browsers, 'chrome', 84)).toBe(true)
          expect(hasVersion(browsers, 'chrome', 85)).toBe(false)
          expect(hasVersion(browsers, 'ie', 11)).toBe(true)
        })

        it('should not return browsers the query does not talk about', () => {
          const browsers = getBrowsersList({
            browsers: ['chrome >= 85'],
            unsupported: true
          })

          expect(browsers.every(browser => browser.family === 'chrome')).toBe(true)
        })

        it('should return browsers which defaults exclude as dead', () => {
          const browsers = getBrowsersList({
            browsers: ['defaults'],
            unsupported: true
          })

          expect(hasVersion(browsers, 'ie', 11)).toBe(true)
        })

        it('should resolve browser aliases', () => {
          const browsers = getBrowsersList({
            browsers: ['chrome >= 85', 'not Explorer <= 11'],
            unsupported: true
          })

          expect(hasVersion(browsers, 'ie', 11)).toBe(true)
        })

        it('should use desktop versions for mobile browsers with mobileToDesktop', () => {
          const browsers = getBrowsersList({
            browsers: ['and_chr >= 150'],
            mobileToDesktop: true,
            unsupported: true
          })

          expect(hasVersion(browsers, 'and_chr', 100)).toBe(true)
          expect(hasVersion(browsers, 'and_chr', 150)).toBe(false)
        })
      })
    })
  })
})
