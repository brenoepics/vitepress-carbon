import { parseJson, request } from './http.js'

export function parseRepository(input: string) {
  const match =
    /^https:\/\/github\.com\/([a-z0-9](?:[a-z0-9-]{0,37}[a-z0-9])?)\/([a-z0-9_.-]{1,104})\/?$/i.exec(
      input.trim()
    )
  if (!match) return
  const owner = match[1]
  const name = match[2].replace(/\.git$/i, '')
  if (!name || name.length > 100 || /^\.+$|\.git$/i.test(name)) return
  return { owner, name, url: `https://github.com/${owner}/${name}` }
}

export type Repository = NonNullable<ReturnType<typeof parseRepository>>

const manifests = [
  'package.json',
  'pyproject.toml',
  'Cargo.toml',
  'go.mod',
  'pom.xml',
  'composer.json',
  'Gemfile',
  'requirements.txt'
]

export async function readRepository(repo: Repository, signal?: AbortSignal) {
  const base = 'https://api.github.com/repos/'
  const metadata = parseJson<{
    private: boolean
    description?: string
    full_name?: string
  }>(
    await request('GitHub', base + repo.owner + '/' + repo.name, { signal }),
    'GitHub'
  )
  if (metadata?.private !== false)
    throw new Error('Only public GitHub repositories are supported.')

  // GitHub returns the current name after a transfer. Validate it before
  // using it for subsequent requests and the generated source links.
  const repository =
    parseRepository(`https://github.com/${metadata.full_name}`) ?? repo
  const endpoint = base + repository.owner + '/' + repository.name
  const entries = parseJson<{ type: string; name: string }[]>(
    await request('GitHub', `${endpoint}/contents`, { signal }),
    'GitHub'
  )
  if (!Array.isArray(entries))
    throw new Error('GitHub did not return a repository listing.')

  // Only fetch known paths, never download URLs supplied in repository data.
  const manifest = manifests.find((file) =>
    entries.some((entry) => entry?.type === 'file' && entry.name === file)
  )
  function raw(path: string, limit: number) {
    return request('GitHub', `${endpoint}/${path}`, {
      signal,
      headers: { Accept: 'application/vnd.github.raw+json' },
      truncateAt: limit,
      optional: true
    })
  }

  const [readme, content] = await Promise.all([
    raw('readme', 16_384),
    manifest ? raw(`contents/${manifest}`, 4096) : ''
  ])
  if (!readme.trim() && !content.trim()) {
    throw new Error(
      'No README or supported root manifest found. Add a README and try again.'
    )
  }
  return {
    repository,
    context: {
      repository: repository.url,
      description: metadata.description?.slice(0, 512),
      files: entries.slice(0, 100).map((entry) => entry.name.slice(0, 128)),
      readme,
      manifest: manifest && { name: manifest, content }
    }
  }
}
