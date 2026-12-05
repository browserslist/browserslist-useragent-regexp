import type { UserAgentRegex } from 'ua-regexes-lite'
import type { AstRegExp } from 'regexp-tree/ast'
import type {
  Semver,
  SemverCompareOptions
} from '../semver/types.js'

export interface BrowserRegex extends UserAgentRegex {
  requestVersions: Semver[]
  matchedVersions: Semver[]
  /**
   * Compare options of these versions, over the common ones.
   */
  compareOptions?: SemverCompareOptions
}

export interface BrowserVersionedRegex extends BrowserRegex {
  sourceRegex: RegExp
  regexAst: AstRegExp
}
