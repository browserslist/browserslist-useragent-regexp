import {
  describe,
  it,
  expect
} from 'vitest'
import {
  parseRegex,
  toString
} from './regex.js'

describe('Regex', () => {
  describe('parseRegex', () => {
    it('should parse regex literal with flags', () => {
      expect(
        toString(parseRegex('/a+/y'))
      ).toBe(
        '/a+/y'
      )
    })

    it('should parse pattern which starts with slash', () => {
      expect(
        toString(parseRegex('/foo'))
      ).toBe(
        '/\\/foo/'
      )
    })

    it('should parse pattern which ends with escaped slash', () => {
      expect(
        toString(parseRegex('Edge\\/'))
      ).toBe(
        '/Edge\\//'
      )
    })

    it('should parse string with slashes around as pattern if it is not a valid literal', () => {
      expect(
        toString(parseRegex('/path/to'))
      ).toBe(
        '/\\/path\\/to/'
      )
    })
  })
})
