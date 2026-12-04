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
  optimizeSegmentNumberPatterns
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

    it('should keep groups if regex has backreferences', () => {
      expect(
        toString(optimizeRegex('(?:ab)+(c)\\1'))
      ).toBe(
        '/(?:ab)+(c)\\1/'
      )
    })

    it('should keep groups if regex has named backreferences', () => {
      expect(
        toString(optimizeRegex('(?<n>a)\\k<n>b'))
      ).toBe(
        '/(?<n>a)\\k<n>b/'
      )
    })

    it('should keep regex flags', () => {
      expect(
        toString(optimizeRegex(/chrome/i))
      ).toBe(
        '/chrome/i'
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
