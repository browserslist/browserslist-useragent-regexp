import type {
  AstRegExp,
  AstNode,
  Alternative,
  CapturingGroup,
  Expression
} from 'regexp-tree/ast'
import type { NodePath } from 'regexp-tree'
import RegexpTree from 'regexp-tree'
import type {
  SemverRange,
  RangedSemver,
  SemverCompareOptions
} from '../semver/index.js'
import { clone } from '../utils/index.js'
import {
  AlternativeNode,
  CapturingGroupNode,
  DisjunctionNode,
  DisjunctionCapturingGroupNode,
  MetaCharNode,
  NumberPatternNode,
  NumberCharsNode,
  RepetitionNode,
  SimpleQuantifierNode,
  parseRegex,
  toString,
  isNumberPatternNode,
  isExpressionNode,
  visitors
} from '../regex/index.js'
import { rangeToRegex } from '../numbers/index.js'

/**
 * Get number patterns count from the regex.
 * @param regex - Target regex.
 * @returns Number patterns count.
 */
export function getNumberPatternsCount(regex: string | RegExp | AstNode) {
  const regexAst = parseRegex(regex)
  let count = 0

  RegexpTree.traverse(regexAst, {
    Group(nodePath: NodePath) {
      if (isNumberPatternNode(nodePath.node)) {
        count++
      }
    }
  })

  return count
}

/**
 * Check node whether contains one of the given nodes.
 * @param node - Node to check.
 * @param targets - Nodes to find.
 * @returns Contains or not.
 */
function hasNodes(node: AstNode, targets: AstNode[]) {
  let found = false

  RegexpTree.traverse(node, visitors({
    every({ node: child }) {
      found ||= targets.includes(child)

      return !found
    }
  }))

  return found
}

/**
 * Group node, which is put under quantifier, if it is not a single item,
 * so the quantifier applies to the whole node: `(14)?`, not `14?`.
 * @param parent - Parent of the place.
 * @param node - Node to put.
 * @returns Node to put.
 */
export function groupQuantifiedNode(parent: AstNode | null, node: Expression) {
  return parent?.type === 'Repetition'
    && (node.type === 'Alternative' || node.type === 'Disjunction' || node.type === 'Repetition')
    ? CapturingGroupNode(node)
    : node
}

/**
 * Replace number patterns.
 * @param regex - Target regex.
 * @param numbers - Number patterns to paste.
 * @param numberPatternsCount - Number patterns count to replace.
 * @returns Regex with replaced number patterns.
 */
export function replaceNumberPatterns(
  regex: string | RegExp | AstRegExp,
  numbers: Expression[],
  numberPatternsCount?: number
): AstRegExp
export function replaceNumberPatterns<T extends AstNode>(
  regex: T,
  numbers: Expression[],
  numberPatternsCount?: number
): T

export function replaceNumberPatterns(
  regex: string | RegExp | AstNode,
  numbers: Expression[],
  numberPatternsCount?: number
) {
  let regexAst = parseRegex(regex)
  const numbersToReplace = typeof numberPatternsCount === 'number'
    && numberPatternsCount < numbers.length
    ? numbers.slice(0, numberPatternsCount)
    : numbers.slice()

  RegexpTree.traverse(regexAst, visitors({
    every() {
      return Boolean(numbersToReplace.length)
    },
    Group(nodePath: NodePath) {
      if (isNumberPatternNode(nodePath.node) && numbersToReplace.length) {
        if (regexAst === nodePath.node) {
          regexAst = numbersToReplace.shift()
        } else {
          nodePath.replace(groupQuantifiedNode(nodePath.parent, numbersToReplace.shift()))
        }

        return false
      }

      return true
    }
  }))

  return regexAst
}

/**
 * Get from regex part with number patterns.
 * @param regex - Target regex.
 * @param numberPatternsCount - Number patterns to extract.
 * @returns Regex part with number patterns.
 */
export function getNumberPatternsPart(regex: string | RegExp | AstNode, numberPatternsCount?: number): Expression[] {
  const regexAst = parseRegex(regex)
  const maxNumbersCount = Math.min(
    getNumberPatternsCount(regexAst),
    numberPatternsCount || Infinity
  )
  const expressions: Expression[] = []
  let numbersCounter = 0
  let containsNumberPattern = false

  RegexpTree.traverse(regexAst, visitors({
    every: {
      pre({ node, parent }) {
        if (node === regexAst) {
          return true
        }

        if (!isExpressionNode(node)) {
          return false
        }

        if (parent === regexAst) {
          containsNumberPattern = false
        }

        return numbersCounter < maxNumbersCount
      },
      post({ node, parent }) {
        if (node !== regexAst && parent === regexAst
          && isExpressionNode(node)
          && (containsNumberPattern || numbersCounter > 0 && numbersCounter < maxNumbersCount)
        ) {
          expressions.push(node)
        }
      }
    },
    Group(nodePath: NodePath) {
      if (isNumberPatternNode(nodePath.node) && numbersCounter < maxNumbersCount) {
        containsNumberPattern = true
        numbersCounter++

        return false
      }

      return true
    }
  }))

  if (expressions.length === 1 && !isNumberPatternNode(expressions[0])) {
    return getNumberPatternsPart(expressions[0], maxNumbersCount)
  }

  return expressions
}

/**
 * Ranged semver to regex patterns.
 * @param rangedVersion - Ranged semver.
 * @param options - Semver compare options.
 * @returns Array of regex pattern.
 */
export function rangedSemverToRegex(rangedVersion: RangedSemver, options: SemverCompareOptions) {
  const {
    ignoreMinor,
    ignorePatch,
    allowHigherVersions
  } = options
  const ignoreIndex = rangedVersion[0] === Infinity
    ? 0
    : ignoreMinor
      ? 1
      : ignorePatch
        ? 2
        : 3

  if (allowHigherVersions) {
    const numberPatterns: Expression[][] = []
    let prevWasZero = true
    let d = 0
    let start = 0
    const createMapper = (i: number) => (range: SemverRange, j: number) => {
      if (j >= ignoreIndex) {
        return NumberPatternNode()
      }

      start = Array.isArray(range)
        ? range[0]
        : range

      if (j < i) {
        return NumberCharsNode(start)
      }

      if (j > i) {
        return NumberPatternNode()
      }

      return rangeToRegex(start + d)
    }

    for (let i = ignoreIndex - 1; i >= 0; i--) {
      if (prevWasZero && !rangedVersion[i]) {
        continue
      }

      prevWasZero = false
      numberPatterns.push(rangedVersion.map(createMapper(i)))
      d = 1
    }

    return numberPatterns
  }

  const numberPatterns = rangedVersion.map((range, i) => {
    if (i >= ignoreIndex) {
      return NumberPatternNode()
    }

    if (Array.isArray(range)) {
      return rangeToRegex(
        range[0],
        range[1]
      )
    }

    return NumberCharsNode(range)
  })

  return [numberPatterns]
}

/**
 * Get optional group, `(X|)`, `(|X)` or `X?`, as new `(X|)` group.
 * @param node - Node to check.
 * @param parts - Version parts, which are kept whole.
 * @returns New group and its expressions, which are shared with the node, or null if node is not optional.
 */
export function toOptionalGroup(node: Expression, parts: Expression[] = []): [CapturingGroup, Expression[]] | null {
  let expression: Expression | null

  if (node.type === 'Group' && node.expression?.type === 'Disjunction'
    && (!node.expression.left || !node.expression.right)
  ) {
    expression = node.expression.left || node.expression.right
  } else if (node.type === 'Repetition' && node.quantifier.kind === '?') {
    expression = node.expression.type === 'Group'
      && !isNumberPatternNode(node.expression)
      && !parts.includes(node.expression)
      ? node.expression.expression
      : node.expression
  } else {
    return null
  }

  const expressions = expression?.type === 'Alternative' && !parts.includes(expression)
    ? expression.expressions
    : expression
      ? [expression]
      : []

  return [
    CapturingGroupNode({
      type: 'Disjunction',
      left: {
        type: 'Alternative',
        expressions
      },
      right: null
    }),
    expressions
  ]
}

/**
 * Check expressions whether have number patterns.
 * @param expressions - Expressions to check.
 * @returns Have number patterns or not.
 */
function hasNumberPatterns(expressions: Expression[]) {
  return expressions.some(node => getNumberPatternsCount(node) > 0)
}

/**
 * Nest optional version parts with the same separator,
 * so digits of the skipped part can't be taken by the next one:
 * `(\.(\d+)|)(\.(\d+)|)` becomes `(\.(\d+)(\.(\d+)|)|)`.
 * @param regexAst - Target regex AST.
 */
export function nestOptionalVersionParts(regexAst: AstNode) {
  const alternatives: Alternative[] = []

  // Version can be in a group
  RegexpTree.traverse(regexAst, {
    Alternative({ node }) {
      alternatives.push(node as Alternative)
    }
  })

  alternatives.forEach(({ expressions }) => {
    for (let i = expressions.length - 2; i >= 0; i--) {
      const group = toOptionalGroup(expressions[i])
      const nextGroup = toOptionalGroup(expressions[i + 1])

      if (group && nextGroup
        && hasNumberPatterns(group[1])
        && hasNumberPatterns(nextGroup[1])
        && !isNumberPatternNode(group[1][0])
        && toString(group[1][0]) === toString(nextGroup[1][0])
      ) {
        group[1].push(nextGroup[0])
        expressions.splice(i, 2, group[0])
      }
    }
  })
}

/**
 * Get expressions of required group with one alternative, which has version parts.
 * @param node - Node to check.
 * @param parts - Version parts.
 * @returns Group expressions or null.
 */
function getVersionGroupExpressions(node: Expression, parts: Expression[]) {
  if (node.type !== 'Group' || !node.expression || node.expression.type === 'Disjunction'
    || !hasNodes(node, parts)
  ) {
    return null
  }

  return node.expression.type === 'Alternative' && !parts.includes(node.expression)
    ? node.expression.expressions
    : [node.expression]
}

/**
 * Version in group or under `?` at the top of regex is taken with the group,
 * so absent version parts and the end of version are handled the same way as at the top:
 * `Foo(\/(\d+)|)` has version part `(\/(\d+)|)`.
 * @param numberPatternsPart - Regex part with number patterns.
 * @param topExpressions - Top level expressions of regex.
 * @returns Regex part with version.
 */
export function liftNumberPatternsPart(numberPatternsPart: Expression[], topExpressions: Expression[]) {
  const [first] = numberPatternsPart

  if (!first || topExpressions.includes(first)) {
    return numberPatternsPart
  }

  const container = topExpressions.find(node => hasNodes(node, [first]))
  const isWrapper = container && (
    container.type === 'Group' && container.expression?.type !== 'Disjunction'
    || toOptionalGroup(container)
  )

  return isWrapper
    ? [container]
    : numberPatternsPart
}

/**
 * Check version part whether can be zero.
 * @param part - Version part.
 * @returns Can be zero or not.
 */
function canBeZero(part: Expression) {
  return new RegExp(`^(${toString(part)})$`).test('0')
}

/**
 * Check node whether matches any number.
 * @param node - Node to check.
 * @returns Matches any number or not.
 */
function isAnyNumberNode(node: Expression) {
  return isNumberPatternNode(node) || toString(node) === '\\d+'
}

/**
 * Make optional groups with version parts which can't be zero required,
 * because absent version part is zero.
 * @param expressions - Expressions with version parts.
 * @param parts - Version parts.
 * @returns Whether expressions have required version part which can't be zero.
 */
export function requireNonZeroVersionParts(expressions: Expression[], parts: Expression[]) {
  let hasNonZeroPart = false

  for (let i = 0; i < expressions.length; i++) {
    const node = expressions[i]
    const groupExpressions = !parts.includes(node) && getVersionGroupExpressions(node, parts)

    if (groupExpressions) {
      // Required group around version parts doesn't change what matches
      expressions.splice(i, 1, ...groupExpressions)
      i--
      continue
    }

    const group = !parts.includes(node) && toOptionalGroup(node, parts)

    if (!group) {
      if (parts.includes(node) && !canBeZero(node)) {
        hasNonZeroPart = true
      }
    } else if (requireNonZeroVersionParts(group[1], parts)) {
      expressions.splice(i, 1, ...group[1])
      i += group[1].length - 1
      hasNonZeroPart = true
    } else {
      expressions[i] = group[0]
    }
  }

  return hasNonZeroPart
}

/**
 * Check expressions whether have version parts which don't match any number.
 * @param expressions - Expressions to check.
 * @param parts - Version parts.
 * @returns Have such version parts or not.
 */
function hasExactVersionParts(expressions: Expression[], parts: Expression[]): boolean {
  return expressions.some((node) => {
    if (parts.includes(node)) {
      return !isAnyNumberNode(node)
    }

    const group = toOptionalGroup(node, parts)

    return group !== null && hasExactVersionParts(group[1], parts)
  })
}

/**
 * Create node which matches the end of input.
 * @returns `$` node.
 */
function EndNode() {
  return {
    type: 'Assertion',
    kind: '$'
  } as const
}

/**
 * Create node which matches not digit or the end.
 * @returns `(\D|$)` node.
 */
export function NotDigitOrEndNode() {
  return CapturingGroupNode(DisjunctionNode(
    MetaCharNode('\\D'),
    EndNode()
  ))
}

/**
 * How version is bounded at the end of regex:
 * - `terminator` - needs not digit or the end after it;
 * - `open` - ends with number pattern which matches all longer numbers, so it's bounded with or without terminator;
 * - `bounded` - bounded already;
 * - `unbounded` - can't be bounded.
 */
export type VersionBound = 'terminator' | 'open' | 'bounded' | 'unbounded'

/**
 * Bound optional version part at the end of regex:
 * absent part is zero, so the part is either the requested one, which can be zero, or absent.
 * `(\.0|)` becomes `(\.0?(\D|$)|[^\d.]|$)`.
 * @param expressions - Expressions of the optional part.
 * @param parts - Version parts.
 * @returns Nodes of bounded part or null if it can't be bounded.
 */
function boundOptionalVersionPart(expressions: Expression[], parts: Expression[]) {
  const [separator] = expressions
  const hasSeparator = !parts.includes(separator) && !isNumberPatternNode(separator)
  const separatorChars = !hasSeparator
    ? []
    : separator.type === 'Char' && !(separator.kind === 'meta' && separator.value === '.')
      ? [separator]
      : separator.type === 'CharacterClass' && !separator.negative
        ? separator.expressions
        : null
  const rest = hasSeparator
    ? expressions.slice(1)
    : expressions
  const bound = separatorChars && boundVersionEnd(rest, parts, false)

  if (bound !== 'terminator' && bound !== 'bounded') {
    return null
  }

  const [restNode] = rest
  // The part or nothing before not digit or the end
  const restNodes = bound === 'bounded'
    ? [
      DisjunctionCapturingGroupNode(
        AlternativeNode(rest),
        MetaCharNode('\\D'),
        EndNode()
      )
    ]
    : [
      rest.length === 1 && (restNode.type === 'Char' || restNode.type === 'CharacterClass')
        ? RepetitionNode(restNode, SimpleQuantifierNode('?'))
        : CapturingGroupNode({
          type: 'Disjunction',
          left: AlternativeNode(rest),
          right: null
        }),
      NotDigitOrEndNode()
    ]

  if (!hasSeparator) {
    return restNodes
  }

  // Separator before the part or nothing, not digit and not separator, or the end
  return [
    DisjunctionCapturingGroupNode(
      AlternativeNode(separator, restNodes),
      {
        type: 'CharacterClass',
        negative: true,
        expressions: [MetaCharNode('\\d'), ...clone(separatorChars)]
      },
      EndNode()
    )
  ]
}

/**
 * Bound version at the end of regex, so its last number is not a prefix of other number.
 * @param expressions - Expressions with version parts.
 * @param parts - Version parts.
 * @param isOpen - Version matches higher versions.
 * @returns How version is bounded.
 */
export function boundVersionEnd(expressions: Expression[], parts: Expression[], isOpen: boolean): VersionBound {
  let lastIndex = expressions.length - 1
  let group = lastIndex >= 0
    ? toOptionalGroup(expressions[lastIndex], parts)
    : null

  // Optional parts which match any number don't matter at the end
  while (group && !hasExactVersionParts(group[1], parts)) {
    expressions.pop()
    lastIndex--
    group = lastIndex >= 0
      ? toOptionalGroup(expressions[lastIndex], parts)
      : null
  }

  const last = expressions[lastIndex]

  if (parts.includes(last)) {
    return isOpen || isAnyNumberNode(last)
      ? 'open'
      : 'terminator'
  }

  const boundedPart = !isOpen && group && boundOptionalVersionPart(group[1], parts)

  if (!boundedPart) {
    return 'unbounded'
  }

  expressions.splice(lastIndex, 1, ...boundedPart)

  return 'bounded'
}
