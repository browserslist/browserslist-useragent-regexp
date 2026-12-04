export interface SemverCompareOptions {
  ignoreMinor?: boolean
  ignorePatch?: boolean
  allowZeroSubversions?: boolean
  allowHigherVersions?: boolean
  allowVersionsGap?: boolean
}

export type Semver = [
  number,
  number,
  number
]

export type SemverRange = number | [number, number]

export type RangedSemver = [
  SemverRange,
  SemverRange,
  SemverRange
]

export type SemverLike = string | (number | string)[]

export const SemverPart = {
  Major: 0,
  Minor: 1,
  Patch: 2
} as const
