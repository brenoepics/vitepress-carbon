import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, test, vi } from 'vite-plus/test'
import { runCommand } from '../../packages/cli/src/index'
import { githubPagesTemplate } from '../../packages/cli/src/utils/templates'
import { generateDocs, parseRepository } from '../../shared/generate'

test('the init deployment workflow uses a supported Node.js release', () => {
  expect(githubPagesTemplate('npm').jobs.build.steps).toContainEqual(
    expect.objectContaining({
      with: expect.objectContaining({ 'node-version': 24 })
    })
  )
})

const url = 'https://github.com/example/hello'
const apiKey = 'test-only-provider-key'
const options = { url, apiKey, provider: 'openai' } as const
const draft = JSON.stringify({
  overview: [{ heading: 'Purpose', text: 'Greets developers.' }],
  gettingStarted: [
    { heading: 'Run', text: 'Run the example.', code: 'hello world' }
  ],
  reference: [{ heading: 'Options', text: 'Use --help for details.' }]
})

function mockGitHub() {
  const fetchMock = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(
      Response.json({ private: false, description: 'Hello!' })
    )
    .mockResolvedValueOnce(
      Response.json([
        {
          type: 'file',
          name: 'package.json',
          download_url: 'https://invalid.example'
        },
        { type: 'file', name: '.env' }
      ])
    )
    .mockResolvedValueOnce(
      new Response('Project README' + 'x'.repeat(20000) + 'truncated')
    )
    .mockResolvedValueOnce(new Response('{"name":"hello"}'))
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

describe('repository and provider boundaries', () => {
  test('normalizes a GitHub clone URL', () => {
    expect(parseRepository(` ${url}.git/ `)).toEqual({
      owner: 'example',
      name: 'hello',
      url
    })
  })

  test.each([
    'http://github.com/example/hello',
    'https://github.com.invalid/example/hello',
    'https://token@github.com/example/hello',
    'https://github.com/example/..',
    'https://github.com/example/%2e%2e',
    url + '/tree/main',
    url + '?token=secret',
    url + '#readme'
  ])('rejects %s', (input) => {
    expect(parseRepository(input)).toBeUndefined()
  })

  test('rejects invalid options and cancellation before any requests', async () => {
    const fetchMock = mockGitHub()
    await expect(generateDocs({ ...options, apiKey: '' })).rejects.toThrow(
      'OPENAI_API_KEY'
    )
    await expect(generateDocs({ ...options, model: '../bad' })).rejects.toThrow(
      'Invalid model'
    )
    await expect(
      generateDocs({ ...options, signal: AbortSignal.abort() })
    ).rejects.toThrow()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  test('follows bounded GitHub transfers and links to the current repository', async () => {
    const api = 'https://api.github.com'
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(Response.redirect(api + '/repositories/42', 301))
      .mockResolvedValueOnce(
        Response.json({ private: false, full_name: 'new/hello' })
      )
      .mockResolvedValueOnce(Response.json([]))
      .mockResolvedValueOnce(
        Response.redirect(api + '/repos/newer/hello/readme')
      )
      .mockResolvedValueOnce(new Response('Project README'))
      .mockResolvedValueOnce(
        Response.json({ choices: [{ message: { content: draft } }] })
      )
    vi.stubGlobal('fetch', fetchMock)
    const files = await generateDocs(options)
    expect(files['docs/reference.md']).toContain('https://github.com/new/hello')
    const reads = fetchMock.mock.calls.slice(0, 5)
    expect(reads.map(([url]) => url)).toEqual([
      api + '/repos/example/hello',
      api + '/repositories/42',
      api + '/repos/new/hello/contents',
      api + '/repos/new/hello/readme',
      api + '/repos/newer/hello/readme'
    ])
    for (const [, init] of reads) {
      expect(init).toMatchObject({ credentials: 'omit', redirect: 'manual' })
    }
    expect(JSON.stringify(reads)).not.toContain(apiKey)
  })

  test.each([
    'https://api.github.com.evil.test/repositories/42',
    'https://token@api.github.com/repositories/42',
    'http://api.github.com/repositories/42',
    'https://api.github.com/repos/new/hello/issues',
    'https://api.github.com/repositories/42?token=x',
    'https://api.github.com/users/new'
  ])('rejects unsafe GitHub redirects to %s', async (target) => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        new Response(null, { status: 301, headers: { location: target } })
      )
    vi.stubGlobal('fetch', fetchMock)
    await expect(generateDocs(options)).rejects.toThrow('new GitHub URL')
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  test('explains browser redirects and stops redirect loops', async () => {
    const opaque = Object.defineProperty(new Response(null), 'type', {
      value: 'opaqueredirect'
    })
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(opaque)
      .mockResolvedValue(
        Response.redirect('https://api.github.com/repositories/42')
      )
    vi.stubGlobal('fetch', fetchMock)
    await expect(generateDocs(options)).rejects.toThrow('new GitHub URL')
    expect(fetchMock).toHaveBeenCalledTimes(1)
    await expect(generateDocs(options)).rejects.toThrow('new GitHub URL')
    expect(fetchMock).toHaveBeenCalledTimes(5)
  })

  test('keeps fine-tuned IDs in OpenAI request bodies only', async () => {
    const model = 'ft:gpt-4o-mini-2024-07-18:example::abc123'
    const fetchMock = mockGitHub().mockResolvedValueOnce(
      Response.json({ choices: [{ message: { content: draft } }] })
    )
    await expect(
      generateDocs({ ...options, provider: 'gemini', model })
    ).rejects.toThrow('Invalid model')
    await expect(
      generateDocs({ ...options, model: model + '/other' })
    ).rejects.toThrow('Invalid model')
    expect(fetchMock).not.toHaveBeenCalled()
    await generateDocs({ ...options, model })
    expect(fetchMock.mock.calls[4][1]?.body).toContain(model)
  })

  test('never sends private data or an ungrounded prompt to a provider', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json({ private: true }))
      .mockResolvedValueOnce(Response.json({ private: false }))
      .mockResolvedValueOnce(Response.json([]))
      .mockResolvedValueOnce(new Response('', { status: 404 }))
    vi.stubGlobal('fetch', fetchMock)
    await expect(generateDocs(options)).rejects.toThrow('Only public')
    await expect(generateDocs(options)).rejects.toThrow('No README')
    expect(fetchMock).toHaveBeenCalledTimes(4)
    expect(JSON.stringify(fetchMock.mock.calls)).not.toContain(apiKey)
  })
})

describe('Carbon site generation', () => {
  const cases = [
    {
      provider: 'openai',
      endpoint: 'https://api.openai.com/v1/chat/completions',
      headers: { Authorization: `Bearer ${apiKey}` },
      response: { choices: [{ message: { content: draft } }] }
    },
    {
      provider: 'anthropic',
      endpoint: 'https://api.anthropic.com/v1/messages',
      headers: { 'x-api-key': apiKey },
      response: {
        content: [{ type: 'text', text: '```json\n' + draft + '\n```' }]
      }
    },
    {
      provider: 'gemini',
      endpoint:
        'https://generativelanguage.googleapis.com/v1beta/models/test-model:generateContent',
      headers: { 'x-goog-api-key': apiKey },
      response: { candidates: [{ content: { parts: [{ text: draft }] } }] }
    }
  ] as const

  test.each(cases)(
    'uses only $provider and sends bounded context',
    async ({ provider, endpoint, headers, response }) => {
      const fetchMock = mockGitHub().mockResolvedValueOnce(
        Response.json(response)
      )
      const onProgress = vi.fn()
      const files = await generateDocs({
        ...options,
        provider,
        model: 'test-model',
        onProgress
      })
      const github = 'https://api.github.com/repos/example/hello'
      expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
        github,
        github + '/contents',
        github + '/readme',
        github + '/contents/package.json',
        endpoint
      ])
      expect(JSON.stringify(fetchMock.mock.calls.slice(0, 4))).not.toContain(
        apiKey
      )
      const request = fetchMock.mock.calls[4][1]
      expect(request).toMatchObject({
        method: 'POST',
        headers,
        redirect: 'error',
        credentials: 'omit'
      })
      expect(request?.body).toContain('Project README')
      expect(request?.body).toContain('package.json')
      expect(request?.body).not.toContain('truncated')
      expect(request?.body).not.toContain(apiKey)
      if (provider !== 'gemini') expect(request?.body).toContain('test-model')
      expect(onProgress.mock.calls).toEqual([['reading'], ['generating']])
      expect(files['docs/index.md']).toContain('Greets developers.')
      expect(files['docs/getting-started.md']).toContain('hello world')
      expect(files['docs/reference.md']).toContain(url)
      expect(files['docs/.vitepress/theme/index.ts']).toContain('VPCarbon')
      expect(files['docs/.vitepress/config.mts']).toContain(
        '"/getting-started"'
      )
      expect(JSON.stringify(files)).not.toContain(apiKey)
    }
  )

  test('renders model output as inert text in a fixed set of files', async () => {
    const content = JSON.stringify({
      ...JSON.parse(draft),
      '../write-outside': 'no',
      reference: [
        {
          heading: 'Snippet',
          text: '{{ invalid( }}\n\n<!--@include: ./private.txt -->',
          code: '```\n\n<ScRiPt setup>throw Error("Should not execute")</ScRiPt>'
        }
      ]
    })
    mockGitHub().mockResolvedValueOnce(
      Response.json({ choices: [{ message: { content } }] })
    )
    const files = await generateDocs(options)
    const markdown = files['docs/reference.md']
    expect(Object.keys(files)).toHaveLength(9)
    expect(files['docs/public/favicon.svg']).toContain('<svg')
    expect(files['docs/.vitepress/config.mts']).toContain(
      'excludeIndexPage: false'
    )
    expect(files['../write-outside']).toBeUndefined()
    expect(markdown).toContain('&lt;ScRiPt setup&gt;')
    expect(markdown).not.toMatch(/<script|<!--|{{|```\n/i)
  })

  test('rejects a credential echoed in a draft', async () => {
    const content = draft.replace('Greets developers.', apiKey)
    mockGitHub().mockResolvedValueOnce(
      Response.json({ choices: [{ message: { content } }] })
    )
    await expect(generateDocs(options)).rejects.toThrow(
      'contained a credential'
    )
  })

  test('rejects malformed responses without including provider payloads in errors', async () => {
    mockGitHub().mockResolvedValueOnce(new Response(apiKey, { status: 401 }))
    await expect(generateDocs(options)).rejects.toThrow(
      /^openai request failed \(HTTP 401\). Check your API key, model and account access\.$/
    )
    mockGitHub().mockResolvedValueOnce(
      Response.json({ choices: [{ message: { content: apiKey } }] })
    )
    await expect(generateDocs(options)).rejects.toThrow(
      /^The model returned invalid JSON. Please try again\.$/
    )
    mockGitHub().mockResolvedValueOnce(Response.json({ choices: [] }))
    await expect(generateDocs(options)).rejects.toThrow('incomplete draft')
  })

  test('CLI writes a new directory and refuses to overwrite it before billing', async () => {
    const parent = await mkdtemp(join(tmpdir(), 'vpcar-'))
    const output = join(parent, 'my-docs')
    const args = [url, '--out', output, '--provider', 'anthropic']
    vi.stubEnv('ANTHROPIC_API_KEY', apiKey)
    const fetchMock = mockGitHub().mockResolvedValueOnce(
      Response.json(cases[1].response)
    )
    try {
      await runCommand('generate', [...args])
      const project = JSON.parse(
        await readFile(join(output, 'package.json'), 'utf8')
      )
      expect(project.scripts['docs:build']).toBe('vitepress build docs')
      expect(project.engines.node).toBe('>=22.18.0')
      expect(project.devDependencies['vitepress-carbon']).toBe(
        '^1.7.0 || ^2.0.0'
      )
      expect(project.overrides).toEqual({ 'vite@5': '^6.4.6' })
      expect(project.resolutions).toEqual(project.overrides)
      const workspace = await readFile(
        join(output, 'pnpm-workspace.yaml'),
        'utf8'
      )
      expect(workspace).toContain("'vitepress@1>vite': '^6.4.6'")
      expect(await readFile(join(output, 'docs/index.md'), 'utf8')).toContain(
        'Greets developers.'
      )
      await expect(runCommand('generate', [...args])).rejects.toThrow(
        'already exists'
      )
      expect(fetchMock).toHaveBeenCalledTimes(5)
    } finally {
      await rm(parent, { recursive: true, force: true })
    }
  })
})
