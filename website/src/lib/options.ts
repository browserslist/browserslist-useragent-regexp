export type OptionKey =
  | 'unsupported'
  | 'ignorePatch'
  | 'ignoreMinor'
  | 'allowHigherVersions'
  | 'allowVersionsGap'
  | 'allowZeroSubversions'

export type Options = Partial<Record<OptionKey, boolean>>

/**
 * The options, in the docs' order, with their CLI flags and the library's defaults.
 */
export const OPTIONS: {
  key: OptionKey
  flag: string
  default: boolean
}[] = [
  {
    key: 'unsupported',
    flag: '--unsupported',
    default: false
  },
  {
    key: 'ignorePatch',
    flag: '--ignorePatch',
    default: true
  },
  {
    key: 'ignoreMinor',
    flag: '--ignoreMinor',
    default: false
  },
  {
    key: 'allowHigherVersions',
    flag: '--allowHigherVersions',
    default: false
  },
  {
    key: 'allowVersionsGap',
    flag: '--allowVersionsGap',
    default: false
  },
  {
    key: 'allowZeroSubversions',
    flag: '--allowZeroSubversions',
    default: false
  }
]

/**
 * Why an option has no effect with the other options. The form disables such a checkbox and
 * shows the reason.
 * @param key - The option.
 * @param options - The options checked.
 * @returns The reason, or null when the option has an effect.
 */
export function getOptionDisabledReason(key: string, options: Options) {
  if (options.unsupported && (key === 'allowHigherVersions' || key === 'allowVersionsGap')) {
    return 'Doesn’t apply to unsupported browsers.'
  }

  if (key === 'allowVersionsGap' && !options.allowHigherVersions) {
    return 'Works with allowHigherVersions.'
  }

  return null
}
