/**
 * The badges' counts: the repository's GitHub stars and the package's npm downloads in the last
 * week, fetched at build time.
 */
const GITHUB_REPO = 'browserslist/browserslist-useragent-regexp'
const NPM_PACKAGE = 'browserslist-useragent-regexp'
const countFormat = new Intl.NumberFormat('en-US', {
  notation: 'compact',
  roundingMode: 'floor'
})

async function fetchJson<T>(url: string, headers: Record<string, string> = {}) {
  const response = await fetch(url, {
    headers
  })

  if (!response.ok) {
    throw new Error(`${url} responded with ${response.status}`)
  }

  return await response.json() as T
}

function formatDate(date: Date) {
  return date.toISOString().slice(0, 10)
}

async function getGithubStars() {
  const token = process.env.GITHUB_TOKEN
  // A token lifts the API's limit for the build machine's address, as on CI
  // oxlint-disable-next-line trigen/naming-convention -- the API's name
  const data = await fetchJson<{ stargazers_count: number }>(
    `https://api.github.com/repos/${GITHUB_REPO}`,
    token
      ? {
        authorization: `Bearer ${token}`
      }
      : {}
  )

  return countFormat.format(data.stargazers_count)
}

async function getNpmDownloads() {
  const now = new Date()
  const weekAgo = new Date(now)

  weekAgo.setUTCDate(now.getUTCDate() - 7)

  const data = await fetchJson<{ downloads: number }>(
    `https://api.npmjs.org/downloads/point/${formatDate(weekAgo)}:${formatDate(now)}/${NPM_PACKAGE}`
  )

  return countFormat.format(data.downloads)
}

interface Stats {
  githubStars: string
  npmDownloads: string
}

let stats: Promise<Stats> | undefined

/**
 * Fetches the counts once per build.
 * @returns The counts' words, such as “274” and “310K”.
 */
export function getStats() {
  stats ??= Promise.all([getGithubStars(), getNpmDownloads()])
    .then(([githubStars, npmDownloads]) => ({
      githubStars,
      npmDownloads
    }))
    .catch((error: unknown) => {
      throw new Error('Couldn’t fetch the badges’ counts', {
        cause: error
      })
    })

  return stats
}
