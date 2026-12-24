import MiniSearch from 'minisearch'
import { withBase } from 'vitepress'
import { escapeRegExp } from '../../shared'
import type { CarbonTheme } from '../CarbonTheme.js'

// VitePress 2 defines this even without a CDN. Its local index uses unbased
// paths and word segmentation, whereas 1.x stores the full path and splits
// only on spaces and punctuation.
declare const __ASSETS_BASE__: string
const v2 = typeof __ASSETS_BASE__ !== 'undefined'

export function resultUrl(id: string) {
  return v2 ? withBase(id) : id
}

let segmenter: Intl.Segmenter | undefined
export function tokenizeSearchText(text: string) {
  const words = text.split(/[\n\r\p{Z}\p{P}]+/u)
  if (typeof Intl.Segmenter !== 'function') return words
  const script = /[\p{scx=Han}\p{scx=Hiragana}\p{scx=Katakana}]/u
  return words.flatMap((word) => {
    if (!script.test(word)) return word
    segmenter ??= new Intl.Segmenter(undefined, { granularity: 'word' })
    return word
      .split(/([\p{scx=Han}\p{scx=Hiragana}\p{scx=Katakana}]+)/u)
      .filter(Boolean)
      .flatMap((run) =>
        script.test(run)
          ? Array.from(segmenter!.segment(run), ({ segment }) => segment)
          : run
      )
  })
}

type Loader = () => Promise<{ default: string }>
type Settings = CarbonTheme.LocalSearchOptions['miniSearch']

const indexes = new WeakMap<
  Loader,
  {
    settings: Settings
    locale?: Settings
    index: MiniSearch
  }
>()

export async function loadIndex(
  load: Loader | undefined,
  settings: Settings,
  locale?: Settings
) {
  if (!load) return null
  const cached = indexes.get(load)
  if (cached && cached.settings === settings && cached.locale === locale)
    return cached.index
  const json = (await load()).default
  if (!json) return null
  const index = MiniSearch.loadJSON(json, {
    fields: ['title', 'titles', 'text'],
    storeFields: ['title', 'titles'],
    ...(v2 && { tokenize: tokenizeSearchText }),
    searchOptions: {
      fuzzy: 0.2,
      prefix: true,
      boost: { title: 4, text: 2, titles: 1 },
      ...settings?.searchOptions,
      ...locale?.searchOptions
    },
    ...settings?.options,
    ...locale?.options
  })
  indexes.set(load, { settings, locale, index })
  return index
}

export function termsPattern(terms: Set<string>) {
  if (!terms.size) return
  return new RegExp(
    `(${[...terms]
      .sort((a, b) => b.length - a.length)
      .map(escapeRegExp)
      .join('|')})`,
    'i'
  )
}

// Highlight before rendering. Re-selecting an option never traverses or
// rewrites the DOM, and no search result can introduce markup or event handlers.
export function highlight(text: string, pattern?: RegExp) {
  return (pattern ? text.split(pattern) : [text])
    .map((part, i) => {
      const escaped = part
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
      return i % 2 ? `<mark>${escaped}</mark>` : escaped
    })
    .join('')
}

export function plainTitle(title: string) {
  if (!/[<&]/.test(title)) return title
  const template = document.createElement('template')
  template.innerHTML = title
  return template.content.textContent || ''
}

export function sectionText(root: ParentNode) {
  const sections = new Map<string, string>()
  const headings = root.querySelectorAll('h1,h2,h3,h4,h5,h6')
  for (const heading of headings) {
    const anchor =
      heading.querySelector('a[href^="#"]')?.getAttribute('href')?.slice(1) ??
      heading.id
    const parts: string[] = []
    let sibling = heading.nextElementSibling
    while (sibling && !/^h[1-6]$/i.test(sibling.tagName)) {
      if (sibling.textContent) parts.push(sibling.textContent)
      sibling = sibling.nextElementSibling
    }
    const text = parts.join(' ').replace(/\s+/g, ' ').trim()
    if (!sections.size) sections.set('', text)
    if (anchor) sections.set(anchor, text)
  }
  return sections
}

export async function pageText(path: string, signal: AbortSignal) {
  const url = new URL(path, location.href)
  if (url.origin !== location.origin) return new Map<string, string>()
  const response = await fetch(url, {
    signal,
    mode: 'same-origin',
    redirect: 'error'
  })
  if (!response.ok) return new Map<string, string>()
  const html = await response.text()
  signal.throwIfAborted()
  // Template contents stay inert. Don't instantiate Vue pages, run their
  // lifecycle hooks, load images, or copy interactive elements into the dialog.
  const template = document.createElement('template')
  template.innerHTML = html
  const content =
    template.content.querySelector('.vp-doc') ??
    template.content.querySelector('main')
  if (!content) return new Map<string, string>()
  for (const node of content.querySelectorAll(
    'style,script,iframe,object,svg,button,[aria-hidden="true"],.line-numbers-wrapper,[class*="language-"] > .lang'
  ))
    node.remove()
  // Detached nodes have no layout. Preserve word boundaries between list
  // items, code lines and table cells without reading innerText.
  for (const block of content.querySelectorAll('li,td,th,p,pre,.line,br'))
    block.after(' ')
  return sectionText(content)
}

export function excerpt(text: string, pattern?: RegExp) {
  const index = pattern ? text.search(pattern) : -1
  const start = Math.max(0, index - 56)
  const end = start + 180
  return (
    (start ? '…' : '') +
    highlight(text.slice(start, end), pattern) +
    (end < text.length ? '…' : '')
  )
}
