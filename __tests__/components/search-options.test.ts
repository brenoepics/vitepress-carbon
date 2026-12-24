// @vitest-environment happy-dom
import MiniSearch from 'minisearch'
import { afterEach, describe, expect, test, vi } from 'vite-plus/test'
import {
  loadIndex,
  tokenizeSearchText,
  pageText,
  excerpt,
  termsPattern
} from '../../packages/theme/src/theme/support/local-search'
import {
  resolveSearch,
  withLanguage
} from '../../packages/theme/src/theme/support/docsearch'

afterEach(() => vi.unstubAllGlobals())

describe('local search', () => {
  test('reuses a parsed index until its loader or settings change', async () => {
    const raw = new MiniSearch({
      fields: ['title', 'titles', 'text'],
      storeFields: ['title', 'titles']
    })
    raw.add({ id: '/docs/file', title: 'Example', titles: [], text: 'Snippet' })
    const load = vi.fn(async () => ({ default: JSON.stringify(raw) }))
    const first = await loadIndex(load, undefined)
    expect(first?.search('snippet')[0].id).toBe('/docs/file')
    expect(await loadIndex(load, undefined)).toBe(first)
    expect(load).toHaveBeenCalledOnce()
    expect(
      await loadIndex(load, { searchOptions: { prefix: false } })
    ).not.toBe(first)
    expect(await loadIndex(undefined, undefined)).toBeNull()
  })

  test('v2 tokenization preserves Latin words and segments mixed Japanese text', () => {
    expect(tokenizeSearchText('VitePress設定方法!Vue 3')).toEqual([
      'VitePress',
      '設定',
      '方法',
      'Vue',
      '3'
    ])
  })

  test('extracts inert same-origin text and highlights matches without exposing markup', async () => {
    const fetch = vi.fn().mockResolvedValue(
      new Response(`
      <main><h1 id="intro">Intro</h1>
      <p>Read the <strong>guide</strong>.</p>
      <h2><a href="#usage">Usage</a></h2>
      <p>See &lt;examples&gt;.</p><script>not content</script>
      <button>Copy</button><iframe>hidden</iframe>
      <h2 id="files">Files</h2><ul><li>main.ts</li><li>index.ts</li></ul>
      <div class="language-js"><span class="lang">js</span><pre><code><span class="line">a</span><span class="line">b</span></code></pre></div></main>`)
    )
    vi.stubGlobal('fetch', fetch)
    const signal = new AbortController().signal
    expect((await pageText('https://elsewhere.invalid/', signal)).size).toBe(0)
    const text = await pageText('/guide', signal)
    expect(fetch).toHaveBeenCalledOnce()
    expect(text.get('')).toBe('Read the guide.')
    expect(text.get('usage')).toBe('See <examples>.')
    expect(text.get('files')).toBe('main.ts index.ts a b')
    expect(
      excerpt(text.get('usage')!, termsPattern(new Set(['examples'])))
    ).toBe('See &lt;<mark>examples</mark>&gt;.')
  })
})

describe('Algolia options', () => {
  const keys = { appId: 'app', apiKey: 'public', indexName: 'docs' }
  test('retains OR groups and replaces existing language filters', () => {
    expect(
      withLanguage(
        ['lang:old', ['section:a', 'lang:old', 'section:b'], ['lang:x']],
        'fr'
      )
    ).toEqual([['section:a', 'section:b'], 'lang:fr'])
  })
  test('locale settings merge deeply but replace search parameters', () => {
    const config = resolveSearch(
      {
        ...keys,
        searchParameters: { filters: 'root' },
        askAi: {
          assistantId: 'helper',
          sidePanel: { button: { variant: 'inline' } }
        },
        locales: {
          fr: {
            searchParameters: { facetFilters: 'region:EU' },
            askAi: {
              sidePanel: {
                button: { translations: { buttonText: 'Discuter' } }
              }
            }
          }
        }
      },
      'fr',
      'fr-FR'
    )
    expect(config.keyword).toBe(true)
    expect(config.options.searchParameters).toEqual({
      facetFilters: ['region:EU', 'lang:fr-FR']
    })
    expect(config.options.askAi?.searchParameters).toEqual(
      config.options.searchParameters
    )
    expect(config.panel?.button).toEqual({
      variant: 'inline',
      translations: { buttonText: 'Discuter' }
    })
  })
  test('keeps Agent Studio index settings intact and honors explicit modes', () => {
    const askAi = {
      ...keys,
      assistantId: 'helper',
      sidePanel: true,
      agentStudio: true as const,
      searchParameters: { docs: { filters: 'public' } }
    }
    const standalone = resolveSearch({ askAi }, 'root', 'en')
    expect(standalone.keyword).toBe(false)
    expect(standalone.panel).toBeDefined()
    expect(standalone.options.askAi?.searchParameters).toEqual(
      askAi.searchParameters
    )
    expect(
      resolveSearch({ ...keys, askAi, mode: 'modal' }, 'root', 'en').panel
    ).toBeUndefined()
    expect(
      resolveSearch(
        { ...keys, askAi: 'helper', mode: 'sidePanel' },
        'root',
        'en'
      ).keyword
    ).toBe(false)
    expect(
      resolveSearch({ ...keys, askAi: 'helper', mode: 'hybrid' }, 'root', 'en')
        .panel
    ).toBeDefined()
  })
})
