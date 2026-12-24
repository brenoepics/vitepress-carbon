import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, test, vi } from 'vite-plus/test'
import { runCommand } from '../../packages/cli/src/index'
import { generateDocs, parseRepository } from '../../shared/generate'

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
          code: '```\n\n<script setup>throw Error("Should not execute")</script>'
        }
      ]
    })
    mockGitHub().mockResolvedValueOnce(
      Response.json({ choices: [{ message: { content } }] })
    )
    const files = await generateDocs(options)
    const markdown = files['docs/reference.md']
    expect(Object.keys(files)).toHaveLength(8)
    expect(files['docs/public/favicon.svg']).toContain('<svg')
    expect(files['docs/.vitepress/config.mts']).toContain(
      'excludeIndexPage: false'
    )
    expect(files['../write-outside']).toBeUndefined()
    expect(markdown).toContain('&lt;script setup&gt;')
    expect(markdown).not.toMatch(/<script|<!--|{{|```\n/)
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
