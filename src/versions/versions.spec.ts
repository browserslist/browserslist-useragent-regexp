import {
  describe,
  it,
  expect
} from 'vitest'
import type { BrowserRegex } from '../useragent/types.js'
import {
  toString,
  toRegex
} from '../regex/index.js'
import {
  applyVersionsToRegex,
  applyVersionsToRegexes
} from './versions.js'

describe('Versions', () => {
  describe('versions', () => {
    describe('applyVersionsToRegex', () => {
      it('should work with RegExp', () => {
        expect(
          toString(applyVersionsToRegex(
            /Chrome v(\d+) (\d+) (\d+)/,
            [
              [
                [10, 11],
                0,
                0
              ],
              [
                64,
                0,
                0
              ]
            ],
            {}
          ))
        ).toBe(
          '/Chrome v(1[01] 0 0|64 0 0)(\\D|$)/'
        )
      })

      it('should work with string', () => {
        expect(
          toString(applyVersionsToRegex(
            'Chrome v(\\d+) (\\d+) (\\d+)?',
            [
              [
                [10, 11],
                0,
                0
              ],
              [
                64,
                0,
                0
              ]
            ],
            {}
          ))
        ).toBe(
          '/Chrome v(1[01] 0 0?(\\D|$)|64 0 0?(\\D|$))/'
        )
      })

      it('should apply semver compare options', () => {
        expect(
          toString(applyVersionsToRegex(
            'Chrome v(\\d+)',
            [
              [
                [10, 11],
                0,
                0
              ],
              [
                64,
                2,
                2
              ],
              [
                64,
                0,
                0
              ]
            ],
            {
              ignorePatch: true,
              allowZeroSubversions: true,
              allowHigherVersions: true
            }
          ))
        ).toBe(
          '/Chrome v([1-9]\\d|\\d{3,})/'
        )
      })

      it('should apply semver to match higher version', () => {
        expect(
          toString(applyVersionsToRegex(
            'Chrome v(\\d+) (\\d+)',
            [
              [
                8,
                2,
                0
              ]
            ],
            {
              ignorePatch: true,
              allowZeroSubversions: true,
              allowHigherVersions: true
            }
          ))
        ).toBe(
          '/Chrome v(8 ([2-9]|\\d{2,})|(9|\\d{2,}) \\d+)/'
        )
      })

      it('should match higher versions only above the newest range when versions gap is allowed', () => {
        expect(
          toString(applyVersionsToRegex(
            'Chrome v(\\d+) (\\d+)',
            [
              [
                8,
                2,
                0
              ],
              [
                10,
                0,
                0
              ]
            ],
            {
              ignorePatch: true,
              allowZeroSubversions: true,
              allowHigherVersions: true,
              allowVersionsGap: true
            }
          ))
        ).toBe(
          '/Chrome v(8 2|([1-9]\\d|\\d{3,}) \\d+)(\\D|$)/'
        )
      })

      it('should not match longer version at the end of regex', () => {
        const regex = toRegex(applyVersionsToRegex(
          /MQQBrowser\/(\d+)(\.(\d+)|)(\.(\d+)|)/,
          [
            [
              14,
              9,
              0
            ]
          ],
          {
            ignorePatch: true
          }
        ))

        expect(regex.test('MQQBrowser/14.9 Mobile')).toBe(true)
        expect(regex.test('MQQBrowser/14.95 Mobile')).toBe(false)
        expect(regex.test('MQQBrowser/140.9 Mobile')).toBe(false)
      })

      it('should match absent version part as zero', () => {
        const regex = toRegex(applyVersionsToRegex(
          /Android (\d+)(\.(\d+)|)(\.(\d+)|)/,
          [
            [
              4,
              4,
              0
            ],
            [
              5,
              0,
              0
            ]
          ],
          {
            ignorePatch: true
          }
        ))

        expect(regex.test('Android 5;')).toBe(true)
        expect(regex.test('Android 4.4;')).toBe(true)
        expect(regex.test('Android 4;')).toBe(false)
      })

      it('should not match other optional patch', () => {
        const regex = toRegex(applyVersionsToRegex(
          /Firefox\/(\d+)\.(\d+)(\.(\d+)|)/,
          [
            [
              140,
              0,
              0
            ]
          ],
          {}
        ))

        expect(regex.test('Firefox/140.0')).toBe(true)
        expect(regex.test('Firefox/140.0.0')).toBe(true)
        expect(regex.test('Firefox/140.0.2')).toBe(false)
      })

      it('should not take digits of absent version part for the next part', () => {
        const regex = toRegex(applyVersionsToRegex(
          /Android (\d+)(\.(\d+)|)(\.(\d+)|)/,
          [
            [
              4,
              0,
              3
            ]
          ],
          {}
        ))

        expect(regex.test('Android 4.0.3;')).toBe(true)
        expect(regex.test('Android 4.3;')).toBe(false)
      })

      it('should require optional version which can\'t be zero', () => {
        expect(
          toString(applyVersionsToRegex(
            /a(\d+)?b/,
            [
              [
                14,
                0,
                0
              ]
            ],
            {
              ignorePatch: true
            }
          ))
        ).toBe(
          '/a14b/'
        )
      })

      it('should bound version in optional group at the end of regex', () => {
        const regex = toRegex(applyVersionsToRegex(
          /Foo(\/(\d+)|)/,
          [
            [
              14,
              0,
              0
            ]
          ],
          {
            ignorePatch: true
          }
        ))

        expect(regex.test('Foo/14')).toBe(true)
        expect(regex.test('Foo/140')).toBe(false)
        expect(regex.test('Foo')).toBe(false)
      })

      it('should bound version in group at the end of regex', () => {
        const regex = toRegex(applyVersionsToRegex(
          /Foo(\/(\d+)\.(\d+))/,
          [
            [
              14,
              2,
              0
            ]
          ],
          {
            ignorePatch: true
          }
        ))

        expect(regex.test('Foo/14.2')).toBe(true)
        expect(regex.test('Foo/14.25')).toBe(false)
      })

      it('should not take digits of absent version part in group for the next part', () => {
        const regex = toRegex(applyVersionsToRegex(
          /Foo(\/(\d+)(\.(\d+)|)(\.(\d+)|)|)/,
          [
            [
              4,
              0,
              3
            ]
          ],
          {}
        ))

        expect(regex.test('Foo/4.0.3')).toBe(true)
        expect(regex.test('Foo/4.3')).toBe(false)
      })

      it('should group version under quantifier', () => {
        expect(
          toString(applyVersionsToRegex(
            /a(\d+)*/,
            [
              [
                14,
                0,
                0
              ]
            ],
            {
              ignorePatch: true
            }
          ))
        ).toBe(
          '/a(14)*/'
        )
      })
    })

    describe('applyVersionsToRegexes', () => {
      const regexes: BrowserRegex[] = [
        {
          family: 'chrome',
          regex: /Chrome (\d+) (\d+) (\d+)/,
          requestVersions: [[64, 0, 0], [73, 0, 0]],
          matchedVersions: [[64, 0, 0], [73, 0, 0]]
        },
        {
          family: 'firefox',
          regex: /FF/,
          requestVersions: [[1, 2, 3]],
          matchedVersions: [[1, 2, 3]]
        },
        {
          family: 'ie',
          regex: /lol serious?/,
          requestVersions: [[5, 0, 0]],
          version: [5, 0, 0],
          matchedVersions: [[5, 0, 0]]
        }
      ]

      it('should return versioned RegExp objects with info', () => {
        expect(
          applyVersionsToRegexes(
            regexes,
            {
              allowZeroSubversions: true,
              allowHigherVersions: true
            }
          ).map(({ regexAst, ...regex }) => ({
            ...regex,
            regex: toRegex(regexAst)
          }))
        ).toEqual([
          {
            ...regexes[0],
            sourceRegex: regexes[0].regex,
            regex: /Chrome (6[4-9]|[7-9]\d|\d{3,}) (\d+) (\d+)/
          },
          {
            ...regexes[1],
            sourceRegex: regexes[1].regex,
            regex: /FF/
          },
          {
            ...regexes[2],
            sourceRegex: regexes[2].regex,
            regex: /lol serious?/
          }
        ])
      })
    })
  })
})
