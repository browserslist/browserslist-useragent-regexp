interface Group {
  id: string
  name: string
  families: string[]
}

/**
 * The browser groups of the regex's highlight. A vendor's desktop and mobile browsers share a
 * group. The legend follows this order.
 */
export const GROUPS = [
  {
    id: 'chrome',
    name: 'Chrome',
    families: ['chrome', 'and_chr']
  },
  {
    id: 'safari',
    name: 'Safari',
    families: ['safari', 'ios_saf']
  },
  {
    id: 'firefox',
    name: 'Firefox',
    families: ['firefox', 'and_ff']
  },
  {
    id: 'edge',
    name: 'Edge',
    families: ['edge']
  },
  {
    id: 'samsung',
    name: 'Samsung Internet',
    families: ['samsung']
  },
  {
    id: 'opera',
    name: 'Opera',
    families: ['opera', 'op_mob', 'op_mini']
  },
  {
    id: 'ie',
    name: 'Internet Explorer',
    families: ['ie', 'ie_mob']
  },
  // Every other family
  {
    id: 'other',
    name: 'Other',
    families: []
  }
] as const satisfies Group[]

export type GroupId = typeof GROUPS[number]['id']

/**
 * The group of a browser family.
 * @param family - The family, as caniuse-lite names it.
 * @returns The group's id.
 */
export function groupOf(family: string): GroupId {
  const group = GROUPS.find(item => (item.families as readonly string[]).includes(family))

  return group ? group.id : 'other'
}
