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

      it('should not match versions lower than the requested ones', () => {
        expect(chromeRegex.test(chrome(40))).toBe(false)
        expect(firefoxRegex.test(firefox(101))).toBe(false)
      })
    })
  })
}, 5 * 60 * 1000)
