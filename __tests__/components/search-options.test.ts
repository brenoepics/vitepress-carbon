// @vitest-environment happy-dom
import MiniSearch from 'minisearch'
import { effectScope } from 'vue'
import { useBodyScrollLock } from '../../packages/theme/src/theme/composables/scroll-lock'
import VPNavBarSearchButton from '../../packages/theme/src/theme/components/VPNavBarSearchButton.vue'
import VPAlgoliaSearchBox from '../../packages/theme/src/theme/components/VPAlgoliaSearchBox.vue'
import { mountWithContext, resetHarnessContext } from '../support/mount'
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
  test('uses translated button text as the accessible name by default', () => {
    const wrapper = mountWithContext(VPNavBarSearchButton, {
      context: {
        theme: {
          search: {
            provider: 'local',
            options: {
              locales: {
                root: { translations: { button: { buttonText: 'Rechercher' } } }
              }
            }
          }
        }
      }
    })
    try {
      expect(wrapper.get('button').attributes('aria-label')).toBe('Rechercher')
      expect(wrapper.text()).toContain('Rechercher')
    } finally {
      wrapper.unmount()
      resetHarnessContext()
    }
  })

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

  test('retains global query settings when a locale overrides just one option', async () => {
    const index = new MiniSearch({
      fields: ['title', 'titles', 'text'],
      storeFields: ['title', 'titles']
    })
    index.add({ id: '/fr/', title: 'Bonjour', titles: [], text: 'Guide' })
    const load = vi.fn(async () => ({ default: JSON.stringify(index) }))
    const base = { searchOptions: { prefix: false } }
    const locale = { searchOptions: { fuzzy: false } }
    const fr = await loadIndex(load, base, locale)
    expect(fr?.search('Bon')).toHaveLength(0)
    expect(fr?.search('Bonjour')).toHaveLength(1)
    expect(await loadIndex(load, base, locale)).toBe(fr)
    expect(load).toHaveBeenCalledOnce()
    expect(
      (
        await loadIndex(load, base, { searchOptions: { prefix: true } })
      )?.search('Bon')
    ).toHaveLength(1)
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
  test('reports invalid configuration without removing working controls', () => {
    const panelOnly = resolveSearch(
      { mode: 'hybrid', askAi: { ...keys, assistantId: 'helper' } },
      'root',
      'en'
    )
    expect(panelOnly.warning).toContain('Hybrid search')
    expect(panelOnly.panel).toBeDefined()
    const keywordOnly = resolveSearch({ ...keys, mode: 'hybrid' }, 'root', 'en')
    expect(keywordOnly.keyword).toBe(true)
    expect(keywordOnly.warning).toContain('assistantId')
    expect(
      resolveSearch({ ...keys, mode: 'modal' }, 'root', 'en').warning
    ).toBeUndefined()
  })

  test('localizes the trigger and does not intercept a disabled Ask AI shortcut', () => {
    const wrapper = mountWithContext(VPAlgoliaSearchBox, {
      props: {
        algolia: {
          ...keys,
          askAi: {
            assistantId: 'helper',
            sidePanel: { keyboardShortcuts: { 'Ctrl/Cmd+I': false } }
          },
          locales: {
            root: {
              askAi: {
                sidePanel: {
                  button: { translations: { buttonAriaLabel: 'Assistance' } }
                }
              }
            }
          }
        }
      }
    })
    try {
      const trigger = wrapper.get('.ask-ai')
      expect(trigger.attributes('aria-label')).toBe('Assistance')
      expect(trigger.attributes('aria-keyshortcuts')).toBeUndefined()
      const event = new KeyboardEvent('keydown', {
        key: 'i',
        ctrlKey: true,
        cancelable: true
      })
      window.dispatchEvent(event)
      expect(event.defaultPrevented).toBe(false)
      expect(wrapper.emitted('open')).toBeUndefined()
    } finally {
      wrapper.unmount()
      resetHarnessContext()
    }
  })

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

test('overlapping drawers and search release body scroll only after the last closes', () => {
  const sidebar = effectScope()
  const search = effectScope()
  const original = document.body.style.overflow
  const gutter = document.documentElement.style.scrollbarGutter
  try {
    document.body.style.overflow = 'auto'
    const first = sidebar.run(useBodyScrollLock)!
    first.value = true
    const second = search.run(useBodyScrollLock)!
    second.value = true
    sidebar.stop()
    expect(document.body.style.overflow).toBe('hidden')
    second.value = false
    expect(document.body.style.overflow).toBe('auto')
    expect(document.documentElement.style.scrollbarGutter).toBe(gutter)
  } finally {
    sidebar.stop()
    search.stop()
    document.body.style.overflow = original
  }
})
