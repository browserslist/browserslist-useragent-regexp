/**
 * Which browser each part of the regex serves, for the highlight. The library joins the families'
 * regexes and factors their common parts out, so the regex's top-level parts no longer map to
 * families. So each branch of the regex's alternatives is tried: strings that run through it go
 * to the families' own regexes. A branch that only one group's regexes match is that group's
 * part; a branch that several groups match is walked into. Parts that several groups share, such
 * as `\.0` or `(\D|$)`, stay unmarked.
 */
import type {
  Disjunction,
  Expression
} from 'regexp-tree/ast'
import RegexpTree from 'regexp-tree'
import {
  type GroupId,
  groupOf
} from './groups.ts'

export interface Part {
  start: number
  end: number
  group: GroupId
}

export interface FamilyRegexes {
  family: string
  regexes: string[]
}

type Branch = Expression | null

interface Choice {
  node: Disjunction
  branch: Branch
}

// The character a sample takes for a class such as \d or .
const META: Record<string, string> = {
  '\\d': '0',
  '\\D': 'x',
  '\\w': 'a',
  '\\W': ' ',
  '\\s': ' ',
  '\\S': 'a',
  '.': 'x'
}
// The characters a negated class such as [^)] is tried with, in this order
const CANDIDATES = 'axyz0 '

function offsets(node: Expression) {
  if (!node.loc) {
    throw new Error('The regex was parsed without locations')
  }

  return node.loc
}

// Whether `inner` lies within `outer` in the regex's source
function contains(outer: Expression, inner: Expression) {
  const outerLoc = offsets(outer)
  const innerLoc = offsets(inner)

  return innerLoc.start.offset >= outerLoc.start.offset
    && innerLoc.end.offset <= outerLoc.end.offset
}

// An alternative's branches in order, null standing for an empty one. The parser nests a|b|c as
// (a|b)|c
function branchesOf(node: Branch): Branch[] {
  return node?.type === 'Disjunction'
    ? [...branchesOf(node.left), ...branchesOf(node.right)]
    : [node]
}

// One string the node matches. At each alternative it takes the branch `pick` gives; a part the
// regex may leave out, such as (…)? or {0,100}, appears once when `wants` asks for it
function sample(
  node: Expression,
  pick: (node: Disjunction) => Branch,
  wants: (node: Expression) => boolean
): string {
  switch (node.type) {
    case 'Alternative':
      return node.expressions.map(child => sample(child, pick, wants)).join('')

    case 'Disjunction': {
      const branch = pick(node)

      return branch ? sample(branch, pick, wants) : ''
    }

    case 'Group':
      return node.expression ? sample(node.expression, pick, wants) : ''

    case 'Repetition': {
      const { quantifier } = node
      let times = quantifier.kind === '+'
        ? 1
        : quantifier.kind === 'Range'
          ? quantifier.from
          : 0

      if (times === 0 && wants(node)) {
        times = 1
      }

      return sample(node.expression, pick, wants).repeat(times)
    }

    case 'Char':
      return node.kind === 'meta'
        ? META[node.value] ?? 'x'
        : String.fromCodePoint(node.codePoint)

    case 'CharacterClass': {
      if (node.negative) {
        const negated = new RegExp(offsets(node).source)

        return CANDIDATES.split('').find(char => negated.test(char)) ?? 'a'
      }

      // An empty class, [], takes no character
      const [first] = node.expressions

      if (!first) {
        return ''
      }

      return sample(first.type === 'ClassRange' ? first.from : first, pick, wants)
    }

    // An anchor, such as $, takes no character
    default:
      return ''
  }
}

function walkParts(source: string, families: FamilyRegexes[]) {
  const tests = families.flatMap(({ family, regexes }) => regexes.map(regex => ({
    group: groupOf(family),
    regex: new RegExp(regex)
  })))
  // Each node's place counts the parsed literal's first slash
  const ast = RegexpTree.parse(`/${source}/`, {
    captureLocations: true
  })
  const alternatives: Disjunction[] = []

  RegexpTree.traverse(ast, {
    Disjunction({ node }) {
      alternatives.push(node)
    }
  })

  const branches = new Map(alternatives.map(node => [node, branchesOf(node)]))
  const branchesAt = (node: Disjunction) => branches.get(node) ?? []
  // The groups whose regexes match a string that runs through the target. The strings take, one
  // at a time, each branch of every alternative they can pass on their way, and the target's own
  // path or the first branch everywhere else
  const servedBy = (target: Expression) => {
    // The alternatives around the target, each with its branch that leads to it
    const around = new Map<Disjunction, Branch>()

    for (const node of alternatives) {
      if (node !== target && contains(node, target)) {
        around.set(
          node,
          branchesAt(node).find(branch => branch && contains(branch, target)) ?? null
        )
      }
    }

    // An alternative in another branch of one around the target is never on its way
    const onTheWay = alternatives.filter(node => !around.has(node) && ![...around].some(
      ([outer, branch]) => contains(outer, node) && !(branch && contains(branch, node))
    ))
    const choices: (Choice | null)[] = [null]

    for (const node of onTheWay) {
      for (const branch of branchesAt(node)) {
        choices.push({
          node,
          branch
        })
      }
    }

    const groups = new Set<GroupId>()

    for (const choice of choices) {
      const chosen = choice?.branch
      const pick = (node: Disjunction) => {
        const list = branchesAt(node)

        if (choice?.node === node) {
          return choice.branch
        }

        if (chosen) {
          const toChoice = list.find(branch => branch && contains(branch, chosen))

          if (toChoice) {
            return toChoice
          }
        }

        return list.find(branch => branch && contains(branch, target)) ?? list[0] ?? null
      }
      const wants = (node: Expression) => contains(node, target)
        || Boolean(chosen && contains(node, chosen))
      const text = ast.body ? sample(ast.body, pick, wants) : ''

      for (const test of tests) {
        if (!groups.has(test.group) && test.regex.test(text)) {
          groups.add(test.group)
        }
      }

      // A second group is enough to walk into the target
      if (groups.size > 1) {
        break
      }
    }

    return groups
  }
  const parts: Part[] = []
  const walk = (node: Expression, isBranch: boolean) => {
    if (isBranch) {
      const [group, ...others] = servedBy(node)

      if (group && !others.length) {
        const { start, end } = offsets(node)

        parts.push({
          start: start.offset - 1,
          end: end.offset - 1,
          group
        })

        return
      }
    }

    if (node.type === 'Disjunction') {
      for (const branch of branchesAt(node)) {
        if (branch) {
          walk(branch, true)
        }
      }
    } else if (node.type === 'Alternative') {
      for (const child of node.expressions) {
        walk(child, false)
      }
    } else if ((node.type === 'Group' || node.type === 'Repetition') && node.expression) {
      walk(node.expression, false)
    }
  }

  if (ast.body) {
    walk(ast.body, true)
  }

  return parts.sort((a, b) => a.start - b.start)
}

/**
 * The groups' parts of the regex's source. The highlight only helps to read the regex: a regex
 * the walk can't read gets no parts, so no group is underlined, and the result around it still
 * renders.
 * @param source - The regex's source.
 * @param families - The compile result's families, each with its own regexes.
 * @returns The parts, sorted by their start.
 */
export function findParts(source: string, families: FamilyRegexes[]) {
  try {
    return walkParts(source, families)
  } catch (error) {
    console.error(error)

    return []
  }
}
