import {
  describe,
  it,
  expect
} from 'vitest'
import { toString } from '../regex/index.js'
import { rangeToRegex } from './range.js'

describe('Numbers', () => {
  describe('range', () => {
    describe('rangeToRegex', () => {
      it('should return number pattern for Infinity (\'all\') version', () => {
        expect(
          toString(rangeToRegex(Infinity))
        ).toBe(
          '\\d+'
        )
      })

      it('should return ray pattern', () => {
        expect(
          toString(rangeToRegex(6))
        ).toBe(
          '([6-9]|\\d{2,})'
        )
      })

      it('should return segment pattern', () => {
        expect(
          toString(rangeToRegex(6, 8))
        ).toBe(
          '[6-8]'
        )
      })

      it('should match only numbers of the segment', () => {
        const segments = [
          [7, 1234],
          [1000, 1999],
          [2005, 2100],
          [10010, 10999],
          [190, 210],
          [150, 205],
          [1090, 2010]
        ]

        segments.forEach(([from, to]) => {
          const regex = new RegExp(`^(${toString(rangeToRegex(from, to))})$`)
          const wrongNumbers: number[] = []

          for (let i = 0; i <= to * 2; i++) {
            if (regex.test(String(i)) !== (i >= from && i <= to)) {
              wrongNumbers.push(i)
            }
          }

          expect(wrongNumbers).toEqual([])
        })
      })

      it('should match only numbers of every segment up to 220', () => {
        const wrongSegments: string[] = []

        for (let to = 1; to <= 220; to++) {
          for (let from = 0; from < to; from++) {
            const regex = new RegExp(`^(${toString(rangeToRegex(from, to))})$`)

            for (let i = 0; i <= to * 2; i++) {
              if (regex.test(String(i)) !== (i >= from && i <= to)) {
                wrongSegments.push(`${from}-${to}`)
                break
              }
            }
          }
        }

        expect(wrongSegments).toEqual([])
      }, 30 * 1000)
    })
  })
})
