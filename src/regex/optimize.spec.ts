import {
  describe,
  it,
  expect
} from 'vitest'
import { toString } from './regex.js'
import {
  AlternativeNode,
  CharacterClassNode,
  ClassRangeNode,
  SimpleCharNode
} from './nodes.js'
import {
  optimizeRegex,
  optimizeSegmentNumberPatterns,
  trimRegexMatch
} from './optimize.js'

describe('Regex', () => {
  describe('optimizeRegex', () => {
    it('should remove braces', () => {
      expect(
        toString(optimizeRegex('(Family)foo(NotFamily)(bar)'))
      ).toBe(
        '/FamilyfooNotFamilybar/'
      )

      expect(
        toString(optimizeRegex('(?:Family)'))
      ).toBe(
        '/Family/'
      )

      expect(
        toString(optimizeRegex('(Family)foo(NotFamily|bar)'))
      ).toBe(
        '/Familyfoo(NotFamily|bar)/'
      )

      expect(
        toString(optimizeRegex('(Family)(foo)?(?=NotFamily)'))
      ).toBe(
        '/Family(foo)?(?=NotFamily)/'
      )
    })

    it('should remove top braces', () => {
      expect(
        toString(optimizeRegex('/(chrome|safari)/'))
      ).toBe(
        '/chrome|safari/'
      )

      expect(
        toString(optimizeRegex('/(chrome|safari) post/'))
      ).toBe(
        '/(chrome|safari) post/'
      )
    })

    it('should make groups uncapturable', () => {
      expect(
        toString(optimizeRegex('(?:Family)+'))
      ).toBe(
        '/(Family)+/'
      )
    })

    it('should merge disjunctions', () => {
      expect(
        toString(optimizeRegex('/chrome|(safari|firefox)|opera/'))
      ).toBe(
        '/chrome|safari|firefox|opera/'
      )

      expect(
        toString(optimizeRegex('/(chrome|(safari|firefox)|opera)/'))
      ).toBe(
        '/chrome|safari|firefox|opera/'
      )

      expect(
        toString(optimizeRegex('/(chrome|(safari|(firefox|edge))|opera)/'))
      ).toBe(
        '/chrome|safari|firefox|edge|opera/'
      )
    })

    it('should remove unnecessary escapes in ranges', () => {
      expect(
        toString(optimizeRegex('[\\.\\[]'))
      ).toBe(
        '/[.[]/'
      )
    })

    it('should factor common start of alternatives', () => {
      expect(
        toString(optimizeRegex('/chrome|chromium/'))
      ).toBe(
        '/chrom(e|ium)/'
      )
    })

    it('should factor common end of alternatives', () => {
      expect(
        toString(optimizeRegex('/foo\\.0|bar\\.0/'))
      ).toBe(
        '/(foo|bar)\\.0/'
      )
    })

    it('should factor common start and end of alternatives', () => {
      expect(
        toString(optimizeRegex('/109\\.0|146\\.0/'))
      ).toBe(
        '/1(09|46)\\.0/'
      )
    })

    it('should merge single characters to character class', () => {
      expect(
        toString(optimizeRegex('/1\\d|2\\d|3\\d/'))
      ).toBe(
        '/[1-3]\\d/'
      )
    })

    it('should make alternative with empty one optional', () => {
      expect(
        toString(optimizeRegex('/ab|a/'))
      ).toBe(
        '/ab?/'
      )
    })

    it('should not factor alternatives when regex gets longer', () => {
      expect(
        toString(optimizeRegex('/abc|ade/'))
      ).toBe(
        '/abc|ade/'
      )
    })

    it('should not combine repeating patterns', () => {
      expect(
        toString(optimizeRegex('/Edge?\\/(14[8-9]|1[5-9]\\d|[2-9]\\d\\d|\\d{4,})\\.\\d+/'))
      ).toBe(
        '/Edge?\\/(14[89]|1[5-9]\\d|[2-9]\\d\\d|\\d{4,})\\.\\d+/'
      )
    })
  })

  describe('trimRegexMatch', () => {
    it('should remove optional parts at the end', () => {
      expect(
        toString(trimRegexMatch('/Firefox\\/1(\\.\\d+|)/'))
      ).toBe(
        '/Firefox\\/1/'
      )
    })

    it('should remove extra repeats at the start and at the end', () => {
      expect(
        toString(trimRegexMatch('/\\d+Safari\\/\\d+/'))
      ).toBe(
        '/\\dSafari\\/\\d/'
      )
    })

    it('should trim alternatives of the group at the end', () => {
      expect(
        toString(trimRegexMatch('/OS (1[._]\\d+|2)([._]\\d+|)/'))
      ).toBe(
        '/OS (1[._]\\d|2)/'
      )
    })

    it('should keep parts before assertions', () => {
      expect(
        toString(trimRegexMatch('/a(b|)(?=c)/'))
      ).toBe(
        '/a(b|)(?=c)/'
      )

      expect(
        toString(trimRegexMatch('/a(b|)$/'))
      ).toBe(
        '/a(b|)$/'
      )
    })

    it('should keep the end of version', () => {
      expect(
        toString(trimRegexMatch('/Firefox\\/140\\.0(\\D|$)/'))
      ).toBe(
        '/Firefox\\/140\\.0(\\D|$)/'
      )
    })

    it('should keep regex which matches empty string', () => {
      expect(
        toString(trimRegexMatch('/a|b?/'))
      ).toBe(
        '/a|b?/'
      )
    })
  })

  describe('optimizeSegmentNumberPatterns', () => {
    const DigitRangeNode = (from: number, to: number) => CharacterClassNode(
      ClassRangeNode(SimpleCharNode(from), SimpleCharNode(to))
    )

    it('should merge patterns which differ in one digit', () => {
      expect(
        optimizeSegmentNumberPatterns([
          AlternativeNode(SimpleCharNode(1), SimpleCharNode(2)),
          AlternativeNode(SimpleCharNode(1), DigitRangeNode(3, 9))
        ]).map(toString)
      ).toEqual([
        '1[2-9]'
      ])
    })

    it('should not merge patterns which differ in more digits', () => {
      expect(
        optimizeSegmentNumberPatterns([
          AlternativeNode(SimpleCharNode(1), SimpleCharNode(5)),
          AlternativeNode(DigitRangeNode(2, 9), DigitRangeNode(6, 9))
        ]).map(toString)
      ).toEqual([
        '15',
        '[2-9][6-9]'
      ])
    })
  })
})
