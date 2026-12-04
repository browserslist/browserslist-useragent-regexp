import type {
  AstRegExp,
  AstNode,
  Expression,
  Char,
  ClassRange,
  Quantifier
} from 'regexp-tree/ast'
import type { TransformResult } from 'regexp-tree'
import RegexpTree from 'regexp-tree'
import {
  isCharNode,
  isDigitRangeNode,
  parseRegex,
  toString
} from './regex.js'
import {
  CapturingGroupNode,
  CharacterClassNode,
  RangeQuantifierNode,
  RepetitionNode,
  SimpleQuantifierNode
} from './nodes.js'

/**
 * Regex nodes which match one after another.
 */
type Sequence = Expression[]

/**
 * regexp-tree types miss the blacklist argument.
 */
const regexpTreeOptimize = RegexpTree.optimize as (
  regexp: AstRegExp,
  whitelist?: string[],
  options?: {
    blacklist?: string[]
  }
) => TransformResult<AstRegExp>
/**
 * `combineRepeatingPatterns` makes some parts longer, like `11` into `1{2}` and `\d\d` into `\d{2}`,
 * because regexp-tree keeps a transform when the whole regex gets shorter.
 */
const regexpTreeBlacklist = ['combineRepeatingPatterns']
/**
 * Factoring makes character classes and groups, the rest of the regex is already optimized.
 */
const regexpTreeFactoredWhitelist = [
  'charClassRemoveDuplicates',
  'charClassClassrangesToChars',
  'charClassToMeta',
  'charClassToSingleChar',
  'charEscapeUnescape',
  'charClassClassrangesMerge',
  'removeEmptyGroup',
  'ungroup'
]
/**
 * Factoring and regexp-tree optimizations enable each other, so they run by turns until the regex stops getting shorter.
 */
const MAX_OPTIMIZE_PASSES = 5
const classMetaChars = new Set([
  '\\d',
  '\\D',
  '\\w',
  '\\W',
  '\\s',
  '\\S'
])
const classSpecialChars = new Set([
  '^',
  '-',
  '[',
  ']',
  '\\'
])
const nodeSources = new WeakMap<AstNode, string>()

/**
 * Get regex source of the node.
 * Nodes are not changed after the source is taken.
 * @param node - AST node.
 * @returns Regex source.
 */
function getSource(node: AstNode) {
  let source = nodeSources.get(node)

  if (source === undefined) {
    source = RegexpTree.generate(node)
    nodeSources.set(node, source)
  }

  return source
}

/**
 * Get regex source length of the nodes sequence.
 * @param sequence - Nodes sequence.
 * @returns Regex source length.
 */
function getSequenceLength(sequence: Sequence) {
  return sequence.reduce((length, node) => length + getSource(node).length, 0)
}

/**
 * Get regex source length of the alternatives.
 * @param alternatives - Nodes sequences.
 * @returns Regex source length.
 */
function getAlternativesLength(alternatives: Sequence[]) {
  return alternatives.reduce((length, sequence) => length + getSequenceLength(sequence) + 1, -1)
}

/**
 * Get the least count of repeats.
 * @param quantifier - Quantifier node.
 * @returns Least count of repeats.
 */
function getQuantifierMin(quantifier: Quantifier) {
  if (quantifier.kind === 'Range') {
    return quantifier.from
  }

  return quantifier.kind === '+'
    ? 1
    : 0
}

/**
 * Check node whether can match empty string without any condition.
 * Assertions are conditions, so they are never empty.
 * @param node - AST node to check.
 * @returns Can match empty string or not.
 */
function canMatchEmpty(node: Expression | null): boolean {
  if (!node) {
    return true
  }

  switch (node.type) {
    case 'Alternative':
      return node.expressions.every(canMatchEmpty)
    case 'Disjunction':
      return canMatchEmpty(node.left) || canMatchEmpty(node.right)
    case 'Group':
      return canMatchEmpty(node.expression)
    case 'Repetition':
      return getQuantifierMin(node.quantifier) === 0 || canMatchEmpty(node.expression)
    default:
      return false
  }
}

/**
 * Node to sequence of nodes.
 * @param node - AST node.
 * @returns Nodes sequence.
 */
function toSequence(node: Expression | null): Sequence {
  if (!node) {
    return []
  }

  if (node.type === 'Alternative') {
    return node.expressions.flatMap(toSequence)
  }

  return [node]
}

/**
 * Get alternatives of the node.
 * @param node - AST node.
 * @returns Nodes sequences.
 */
function getAlternatives(node: Expression | null): Sequence[] {
  if (node?.type === 'Disjunction') {
    return [...getAlternatives(node.left), ...getAlternatives(node.right)]
  }

  return [toSequence(node)]
}

/**
 * Sequence of nodes to node.
 * @param sequence - Nodes sequence.
 * @returns AST node.
 */
function sequenceToNode(sequence: Sequence): Expression | null {
  if (sequence.length > 1) {
    return {
      type: 'Alternative',
      expressions: sequence
    }
  }

  return sequence[0] ?? null
}

/**
 * Alternatives to node.
 * @param alternatives - Nodes sequences.
 * @returns AST node.
 */
function alternativesToNode(alternatives: Sequence[]) {
  return alternatives.map(sequenceToNode).reduce((left, right) => ({
    type: 'Disjunction',
    left,
    right
  }))
}

/**
 * Alternatives to sequence of nodes, which can be placed among other nodes.
 * @param alternatives - Nodes sequences.
 * @returns Nodes sequence.
 */
function alternativesToSequence(alternatives: Sequence[]): Sequence {
  if (alternatives.length === 1) {
    return alternatives[0]
  }

  if (alternatives.length === 2) {
    const [a, b] = alternatives
    const optional = !b.length
      ? a
      : !a.length
        ? b
        : null

    // `(a|)` to `a?`
    if (optional?.length === 1
      && (optional[0].type === 'Char' || optional[0].type === 'CharacterClass' || optional[0].type === 'Group')
    ) {
      return [RepetitionNode(optional[0], SimpleQuantifierNode('?'))]
    }
  }

  return [CapturingGroupNode(alternativesToNode(alternatives))]
}

/**
 * Remove duplicate alternatives.
 * @param alternatives - Nodes sequences.
 * @returns Unique nodes sequences.
 */
function uniqueAlternatives(alternatives: Sequence[]) {
  const sources = new Set<string>()

  return alternatives.filter((sequence) => {
    const source = sequence.map(getSource).join('')

    if (sources.has(source)) {
      return false
    }

    sources.add(source)

    return true
  })
}

/**
 * Get node as character class contents.
 * @param node - AST node.
 * @returns Character class contents or null if node can't be placed into character class.
 */
function toCharacterClassExpressions(node: Expression): (Char | ClassRange)[] | null {
  if (node.type === 'CharacterClass') {
    // A special character can mean another thing at another place of the merged class, like `-` in `[a-]`
    return node.negative || node.expressions.some(
      expression => expression.type === 'Char' && classSpecialChars.has(expression.value)
    )
      ? null
      : node.expressions
  }

  if (node.type === 'Char' && (
    node.kind === 'simple'
      ? !classSpecialChars.has(node.value)
      : node.kind === 'meta' && classMetaChars.has(node.value)
  )) {
    return [node]
  }

  return null
}

/**
 * Merge alternatives, which are single characters, to character class.
 * `a|[bc]|\d` to `[abc\d]`.
 * @param alternatives - Nodes sequences.
 * @returns Nodes sequences.
 */
function mergeCharAlternatives(alternatives: Sequence[]) {
  const result: Sequence[] = []
  const classExpressions: (Char | ClassRange)[] = []
  let classIndex = -1
  let classAlternativesCount = 0

  alternatives.forEach((sequence) => {
    const expressions = sequence.length === 1
      ? toCharacterClassExpressions(sequence[0])
      : null

    if (!expressions) {
      result.push(sequence)
      return
    }

    if (classIndex === -1) {
      classIndex = result.length
      result.push(sequence)
    }

    classExpressions.push(...expressions)
    classAlternativesCount++
  })

  if (classAlternativesCount > 1) {
    result[classIndex] = [CharacterClassNode(classExpressions)]
  }

  return result
}

/**
 * Get count of nodes which are the same at the start or at the end of all sequences.
 * @param sequences - Nodes sequences.
 * @param fromEnd - Compare from the end.
 * @returns Common nodes count.
 */
function getCommonLength(sequences: Sequence[], fromEnd: boolean) {
  const [first, ...others] = sequences
  const maxLength = Math.min(...sequences.map(sequence => sequence.length))
  const getSourceAt = (sequence: Sequence, i: number) => getSource(
    sequence[fromEnd ? sequence.length - 1 - i : i]
  )
  const isCommon = (i: number) => others.every(sequence => getSourceAt(sequence, i) === getSourceAt(first, i))
  let length = 0

  while (length < maxLength && isCommon(length)) {
    length++
  }

  return length
}

/**
 * Move common start or end of alternatives out of them.
 * `ab|ac` to `a(b|c)`, `ac|bc` to `(a|b)c`.
 * Alternatives are grouped by the first or the last node, so the order of alternatives can change.
 * @param alternatives - Nodes sequences.
 * @param fromEnd - Factor common end.
 * @returns Nodes sequences.
 */
function factorAlternatives(alternatives: Sequence[], fromEnd: boolean) {
  const groups = new Map<unknown, Sequence[]>()

  alternatives.forEach((sequence) => {
    // Empty alternative has nothing in common with others
    const key = sequence.length
      ? getSource(sequence[fromEnd ? sequence.length - 1 : 0])
      : Symbol('empty')
    const group = groups.get(key)

    if (group) {
      group.push(sequence)
    } else {
      groups.set(key, [sequence])
    }
  })

  const result: Sequence[] = []

  groups.forEach((group) => {
    if (group.length < 2) {
      result.push(...group)
      return
    }

    const commonLength = getCommonLength(group, fromEnd)
    const common = fromEnd
      ? group[0].slice(group[0].length - commonLength)
      : group[0].slice(0, commonLength)
    const rest = alternativesToSequence(
      optimizeAlternatives(group.map(sequence => (
        fromEnd
          ? sequence.slice(0, sequence.length - commonLength)
          : sequence.slice(commonLength)
      )))
    )
    const factored = fromEnd
      ? [...rest, ...common]
      : [...common, ...rest]

    if (getSequenceLength(factored) <= getAlternativesLength(group)) {
      result.push(factored)
    } else {
      result.push(...group)
    }
  })

  return result
}

/**
 * Make alternatives shorter: merge single characters and factor common starts and ends.
 * @param alternatives - Nodes sequences.
 * @returns Nodes sequences.
 */
function optimizeAlternatives(alternatives: Sequence[]): Sequence[] {
  let result = mergeCharAlternatives(uniqueAlternatives(alternatives))
  let length = getAlternativesLength(result)

  while (result.length > 1) {
    let next: Sequence[] | null = null
    let nextLength = length

    for (const fromEnd of [false, true]) {
      const candidate = mergeCharAlternatives(uniqueAlternatives(factorAlternatives(result, fromEnd)))
      const candidateLength = getAlternativesLength(candidate)

      // Fewer alternatives of the same length are still better, common start is preferred
      if (candidate.length < result.length
        && (candidateLength < nextLength || !next && candidateLength === nextLength)
      ) {
        next = candidate
        nextLength = candidateLength
      }
    }

    if (!next) {
      break
    }

    result = next
    length = nextLength
  }

  return result
}

/**
 * Optimize alternatives of all disjunctions in the node.
 * @param node - AST node.
 * @returns Optimized AST node.
 */
function optimizeDisjunctions(node: Expression | null): Expression | null {
  if (!node) {
    return node
  }

  switch (node.type) {
    case 'Disjunction':
      return alternativesToNode(optimizeAlternatives(
        getAlternatives(node).map(sequence => sequence.map(optimizeDisjunctions))
      ))
    case 'Alternative':
      return {
        ...node,
        expressions: node.expressions.map(optimizeDisjunctions)
      }
    case 'Group':
    case 'Repetition':
      return {
        ...node,
        expression: optimizeDisjunctions(node.expression)
      }
    case 'Assertion':
      return 'assertion' in node
        ? {
          ...node,
          assertion: optimizeDisjunctions(node.assertion)
        }
        : node
    default:
      return node
  }
}

/**
 * Optimize regex with regexp-tree and remove unnecessary groups.
 * @param regex - Regex to optimize.
 * @param whitelist - regexp-tree transforms to apply, all by default.
 * @returns Optimized regex AST.
 */
function baseOptimizeRegex(regex: string | RegExp | AstNode, whitelist?: string[]) {
  // Optimization requires filled codePoints
  const regexAst = regexpTreeOptimize(parseRegex(toString(regex)), whitelist, {
    blacklist: regexpTreeBlacklist
  }).getAST()

  RegexpTree.traverse(regexAst, {
    Group(nodePath) {
      const {
        parent,
        node
      } = nodePath
      const { expression } = node

      node.capturing = true

      if (parent.type === 'RegExp'
        || expression.type !== 'Disjunction' && parent.type !== 'Repetition'
        || expression.type === 'Disjunction' && parent.type === 'Disjunction'
      ) {
        nodePath.replace(nodePath.node.expression)
      }
    }
  })

  return regexAst
}

/**
 * Optimize regex.
 * @param regex - Regex to optimize.
 * @returns Optimized regex string.
 */
export function optimizeRegex(regex: string | RegExp | AstRegExp): AstRegExp
export function optimizeRegex<T extends AstNode>(regex: T): T

export function optimizeRegex(regex: string | RegExp | AstNode) {
  let regexAst = baseOptimizeRegex(regex)
  let length = toString(regexAst).length

  for (let i = 0; i < MAX_OPTIMIZE_PASSES; i++) {
    const nextRegexAst = baseOptimizeRegex({
      ...regexAst,
      body: optimizeDisjunctions(regexAst.body)
    }, regexpTreeFactoredWhitelist)
    const nextLength = toString(nextRegexAst).length

    if (nextLength >= length) {
      break
    }

    regexAst = nextRegexAst
    length = nextLength
  }

  return regexAst
}

/**
 * Remove nodes at the start or at the end of the sequence, which don't change whether the sequence is found.
 * @param sequence - Nodes sequence.
 * @param fromEnd - Trim the end.
 * @returns Trimmed nodes sequence, the same array when nothing is trimmed.
 */
function trimSequence(sequence: Sequence, fromEnd: boolean): Sequence {
  let result = sequence

  while (result.length) {
    const index = fromEnd
      ? result.length - 1
      : 0
    const trimmed = trimNode(result[index], fromEnd)

    if (!trimmed) {
      break
    }

    result = [
      ...result.slice(0, index),
      ...trimmed,
      ...result.slice(index + 1)
    ]
  }

  return result
}

/**
 * Trim the node at the start or at the end of the sequence.
 * `a(b|)` is found where `a` is found, as well as `ab+` is found where `ab` is found.
 * @param node - AST node.
 * @param fromEnd - Trim the end.
 * @returns Nodes to replace the node with, or null when the node can't be trimmed.
 */
function trimNode(node: Expression, fromEnd: boolean): Sequence | null {
  if (canMatchEmpty(node)) {
    return []
  }

  if (node.type === 'Alternative') {
    return toSequence(node)
  }

  if (node.type === 'Repetition') {
    const { quantifier } = node
    const min = getQuantifierMin(quantifier)

    if (min === 1) {
      return [node.expression]
    }

    if (quantifier.kind === 'Range' && quantifier.to === min) {
      return null
    }

    return [RepetitionNode(node.expression, RangeQuantifierNode(min, min))]
  }

  if (node.type === 'Group') {
    const alternatives = getAlternatives(node.expression)
    const trimmedAlternatives = alternatives.map(sequence => trimSequence(sequence, fromEnd))

    if (trimmedAlternatives.length === 1) {
      return trimmedAlternatives[0]
    }

    if (trimmedAlternatives.every((sequence, i) => sequence === alternatives[i])) {
      return null
    }

    return [
      {
        ...node,
        expression: alternativesToNode(trimmedAlternatives)
      }
    ]
  }

  return null
}

/**
 * Remove parts of the regex, which don't change whether the regex finds a match:
 * optional parts and extra repeats at the start and at the end of the match.
 * `test` gives the same results with the trimmed regex, `exec` finds shorter matches.
 * @param regex - Regex to trim.
 * @returns Trimmed regex AST.
 */
export function trimRegexMatch(regex: string | RegExp | AstRegExp): AstRegExp {
  const regexAst = parseRegex(regex)
  const alternatives = getAlternatives(regexAst.body).map(
    sequence => trimSequence(trimSequence(sequence, true), false)
  )

  // Regex which matches empty string matches any string
  if (alternatives.some(sequence => !sequence.length)) {
    return regexAst
  }

  return {
    ...regexAst,
    body: alternativesToNode(alternatives)
  }
}

/**
 * Merge digits patterns if possible.
 * @param a
 * @param b
 * @returns Merged node.
 */
export function mergeDigits(a: Expression, b: Expression) {
  if (isCharNode(a) && isCharNode(b) && a.value === b.value) {
    return b
  }

  if (
    isCharNode(a, /\d/) && isDigitRangeNode(b)
    && Number(b.expressions[0].from.value) - Number(a.value) === 1
  ) {
    return {
      ...b,
      expressions: [
        {
          ...b.expressions[0],
          from: a
        }
      ]
    }
  }

  if (
    isDigitRangeNode(a) && isCharNode(b, /\d/)
    && Number(b.value) - Number(a.expressions[0].to.value) === 1
  ) {
    return {
      ...a,
      expressions: [
        {
          ...a.expressions[0],
          to: b
        }
      ]
    }
  }

  return null
}

/**
 * Optimize segment number patterns.
 * @param patterns
 * @returns Optimized segment number patterns.
 */
export function optimizeSegmentNumberPatterns(patterns: Expression[]) {
  return patterns.reduce<Expression[]>((patterns, node) => {
    const prevNode = patterns[patterns.length - 1]

    if (prevNode
      && node.type === 'Alternative' && prevNode.type === 'Alternative'
      && node.expressions.length === prevNode.expressions.length
    ) {
      const merged = prevNode.expressions.reduceRight<Expression[]>((exps, exp, i) => {
        if (!exps) {
          return exps
        }

        const merged = mergeDigits(exp, node.expressions[i])

        if (merged) {
          exps.unshift(merged)
        } else {
          return null
        }

        return exps
      }, [])

      if (merged) {
        node.expressions = merged
        patterns.pop()
      }
    }

    patterns.push(node)

    return patterns
  }, [])
}
