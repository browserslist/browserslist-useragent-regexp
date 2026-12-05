import {
  describe,
  it,
  expect
} from 'vitest'
import { useragents } from '../../test/useragents.js'
import {
  getUserAgentRegex,
  getUserAgentRegexes
} from './useragentRegex.js'

function* getUserAgents() {
  const regexesCache = new Map<string, RegExp>()
  const getRegex = (query: string, allowHigherVersions = true) => {
    const key = `${query}:${allowHigherVersions}`
    let regex = regexesCache.get(key)

    if (!regex) {
      regex = getUserAgentRegex({
        browsers: query,
        allowHigherVersions,
        allowZeroSubversions: true
      })
      regexesCache.set(key, regex)
    }

    return regex
  }

  for (const useragent of useragents) {
    if (useragent.yes) {
      for (const query of useragent.yes) {
        yield {
          ua: useragent.ua,
          regex: getRegex(query, useragent.allowHigherVersions),
          query,
          allowHigherVersions: useragent.allowHigherVersions,
          should: true
        }
      }
    }

    if (useragent.no) {
      for (const query of useragent.no) {
        yield {
          ua: useragent.ua,
          regex: getRegex(query, useragent.allowHigherVersions),
          allowHigherVersions: useragent.allowHigherVersions,
          query,
          should: false
        }
      }
    }
  }
}

interface UserAgentTest {
  ua: string
  regex: RegExp
  query: string
  allowHigherVersions?: boolean
  should: boolean
}

function inspect({ query, ua, should, allowHigherVersions }: UserAgentTest) {
  const info = getUserAgentRegexes({
    browsers: query,
    allowHigherVersions,
    allowZeroSubversions: true
  })
  const message = `${should ? 'Should' : 'Should not'} matches:

Useragent: ${ua}
Query: ${query}
${info.map(_ => `
Source Regex: ${String(_.sourceRegex)}
Regex: ${String(_.regex)}`).join('')}
`

  throw new Error(message)
}

describe('UserAgentRegex', () => {
  it('should create correct regexes', () => {
    const userAgents = getUserAgents()
    let res: boolean

    for (const ua of userAgents) {
      res = ua.regex.test(ua.ua)

      if (res !== ua.should) {
        inspect(ua)
      }
    }
  })

  describe('getUserAgentRegex', () => {
    it('should match nothing without an empty class when no browser has a regex', () => {
      const regex = getUserAgentRegex({
        browsers: 'node 20'
      })

      // RE2 doesn't compile an empty class, `[]`
      expect(regex.source).toBe('[^\\S\\s]')
      expect(regex.test('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36')).toBe(false)
    })

    describe('allowHigherVersions', () => {
      const ie11 = 'Mozilla/5.0 (Windows NT 10.0; Trident/7.0; rv:11.0) like Gecko'
      const presto = (version: string) => `Opera/9.80 (Windows NT 6.1; WOW64) Presto/2.12.388 Version/${version}`
      const opera = (version: number) => `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36 OPR/${version}.0.0.0`

      it('should match higher versions in other regexes of the browser', () => {
        expect(getUserAgentRegex({
          browsers: 'ie 9',
          allowHigherVersions: true
        }).test(ie11)).toBe(true)
        expect(getUserAgentRegex({
          browsers: 'opera 12',
          allowHigherVersions: true
        }).test(opera(100))).toBe(true)
      })

      it('should match higher versions in a regex with the highest version', () => {
        expect(getUserAgentRegex({
          browsers: 'opera 11',
          allowHigherVersions: true
        }).test(presto('12.16'))).toBe(true)
      })

      it('should not match versions between the requested ones with allowVersionsGap', () => {
        const regex = getUserAgentRegex({
          browsers: 'opera 12, opera 120',
          allowHigherVersions: true,
          allowVersionsGap: true
        })

        expect(regex.test(presto('12.10'))).toBe(false)
        expect(regex.test(opera(100))).toBe(false)
        expect(regex.test(opera(130))).toBe(true)
      })
    })

    describe('allowVersionsGap', () => {
      const chrome = (version: number) => `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${version}.0.0.0 Safari/537.36`
      const firefox = (version: number) => `Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:${version}.0) Gecko/20100101 Firefox/${version}.0`
      const chromeRegex = getUserAgentRegex({
        browsers: ['chrome 41', 'chrome >= 109'],
        allowHigherVersions: true,
        allowVersionsGap: true
      })
      const firefoxRegex = getUserAgentRegex({
        browsers: [
          'firefox 102',
          'firefox 115',
          'firefox 116'
        ],
        allowHigherVersions: true,
        allowVersionsGap: true
      })

      it('should match the requested versions', () => {
        expect([41, 109].filter(version => chromeRegex.test(chrome(version)))).toEqual([41, 109])
        expect([102, 115, 116].filter(version => firefoxRegex.test(firefox(version)))).toEqual([102, 115, 116])
      })

      it('should match versions higher than the newest requested one', () => {
        expect([200, 1000].filter(version => chromeRegex.test(chrome(version)))).toEqual([200, 1000])
        expect([117, 200].filter(version => firefoxRegex.test(firefox(version)))).toEqual([117, 200])
      })

      it('should not match versions between the requested ones', () => {
        expect([42, 80, 108].filter(version => chromeRegex.test(chrome(version)))).toEqual([])
        expect([103, 114].filter(version => firefoxRegex.test(firefox(version)))).toEqual([])
      })

      it('should not match versions between the requested ones which differ only in the major', () => {
        const safari = (version: string) => `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/${version} Safari/605.1.15`
        const safariRegex = getUserAgentRegex({
          browsers: ['safari 14.1', 'safari 15.1'],
          allowHigherVersions: true,
          allowVersionsGap: true
        })

        expect(['14.1', '14.5', '15.0', '15.1', '15.4'].filter(version => safariRegex.test(safari(version)))).toEqual(['14.1', '15.1', '15.4'])
      })

      it('should not match versions lower than the requested ones', () => {
        expect(chromeRegex.test(chrome(40))).toBe(false)
        expect(firefoxRegex.test(firefox(101))).toBe(false)
      })
    })

    describe('allowZeroSubversions', () => {
      const safari = (version: string) => `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/${version} Safari/605.1.15`
      const ios = (version: string) => `Mozilla/5.0 (iPhone; CPU iPhone OS ${version} like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1`

      it('should ignore zero subversions of a version next to versions with non-zero ones', () => {
        const regex = getUserAgentRegex({
          browsers: ['safari 15', 'safari 16.4'],
          allowZeroSubversions: true
        })

        expect(['15.0', '15.6', '16.4', '16.4.1', '16.5'].filter(version => regex.test(safari(version)))).toEqual(['15.0', '15.6', '16.4', '16.4.1'])
      })

      it('should ignore zero subversions of a version in a range with non-zero ones', () => {
        const regex = getUserAgentRegex({
          browsers: ['ios_saf 15.0-15.1', 'ios_saf 16.4'],
          allowZeroSubversions: true
        })

        expect(['15_0', '15_6', '16_4', '16_5'].filter(version => regex.test(ios(version)))).toEqual(['15_0', '15_6', '16_4'])
      })
    })

    describe('unsupported', () => {
      const chrome = (version: number) => `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${version}.0.0.0 Safari/537.36`
      const ie11 = 'Mozilla/5.0 (Windows NT 10.0; WOW64; Trident/7.0; rv:11.0) like Gecko'
      const opera = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36 OPR/120.0.0.0'
      const bot = 'Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)'
      const browsers = [
        'chrome >= 85',
        'firefox >= 76',
        'safari >= 14.1',
        'not ie <= 11'
      ]
      const regex = getUserAgentRegex({
        browsers,
        unsupported: true
      })

      it('should match the versions the query does not select', () => {
        expect(regex.test(chrome(84))).toBe(true)
        expect(regex.test(ie11)).toBe(true)
      })

      it('should not match the versions the query selects and newer ones', () => {
        expect(regex.test(chrome(85))).toBe(false)
        expect(regex.test(chrome(300))).toBe(false)
      })

      it('should not match browsers the query does not talk about', () => {
        expect(regex.test(opera)).toBe(false)
        expect(regex.test(bot)).toBe(false)
      })

      it('should ignore allowHigherVersions', () => {
        const regexWithHigherVersions = getUserAgentRegex({
          browsers,
          unsupported: true,
          allowHigherVersions: true
        })

        expect(regexWithHigherVersions.test(chrome(84))).toBe(true)
        expect(regexWithHigherVersions.test(chrome(85))).toBe(false)
      })

      describe('ignored version parts', () => {
        const android = (version: string) => `Mozilla/5.0 (Linux; U; Android ${version}; en-us; Nexus 5 Build/KOT49H) AppleWebKit/534.30 (KHTML, like Gecko) Version/4.0 Mobile Safari/534.30`
        const ios = (version: string) => `Mozilla/5.0 (iPhone; CPU iPhone OS ${version} like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1`
        const androidRegex = getUserAgentRegex({
          browsers: 'android 4.4',
          unsupported: true
        })
        const iosRegex = getUserAgentRegex({
          browsers: 'ios_saf 18.5-18.7',
          unsupported: true,
          ignoreMinor: true
        })

        it('should not match the selected versions', () => {
          expect(androidRegex.test(android('4.4.2'))).toBe(false)
          expect(iosRegex.test(ios('18_6'))).toBe(false)
        })

        it('should match the unsupported versions', () => {
          expect(androidRegex.test(android('4.4.3'))).toBe(true)
          expect(androidRegex.test(android('4.1.2'))).toBe(true)
          expect(iosRegex.test(ios('18_3'))).toBe(true)
          expect(iosRegex.test(ios('17_1'))).toBe(true)
        })
      })
    })
  })
}, 5 * 60 * 1000)
