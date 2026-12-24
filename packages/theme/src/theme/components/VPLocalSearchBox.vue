<script lang="ts" setup>
import localSearchIndex from '@localSearchIndex'
import {
  computedAsync,
  debouncedWatch,
  onKeyStroke,
  useEventListener,
  useLocalStorage,
  useScrollLock,
  useSessionStorage
} from '@vueuse/core'
import { useFocusTrap } from '@vueuse/integrations/useFocusTrap'
import MiniSearch, { type SearchResult } from 'minisearch'
import Mark from 'mark.js/src/vanilla.js'
import { dataSymbol, inBrowser, useRouter } from 'vitepress'
import {
  computed,
  createApp,
  markRaw,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  watch,
  watchEffect,
  type Ref
} from 'vue'
import { escapeRegExp, isActive } from '../../shared'
import { useData } from '../composables/data'
import { useSidebar } from '../composables/sidebar'
import { getFlatSideBarLinks } from '../support/sidebar'
import { normalizeLink } from '../support/utils'
import { LRUCache } from '../support/lru'
import { createSearchTranslate } from '../support/translation'
import { pathToFile } from '../composables/utils'
import type { ModalTranslations } from '../../vp-node'

const emit = defineEmits<(e: 'close') => void>()

const el = shallowRef<HTMLElement>()
const resultsEl = shallowRef<HTMLElement>()

/* Search */

const searchIndexData = shallowRef(localSearchIndex)

// hmr
if (import.meta.hot) {
  import.meta.hot.accept('@localSearchIndex', (m) => {
    if (m) {
      searchIndexData.value = m.default
    }
  })
}

interface Result {
  title: string
  titles: string[]
  text?: string
}

const vitePressData = useData()
useFocusTrap(el, {
  immediate: true,
  initialFocus: '#localsearch-input',
  delayInitialFocus: false,
  onPostActivate: () => focusSearchInput()
})
const { localeIndex, theme } = vitePressData
const searchIndex = computedAsync(async () =>
  markRaw(
    MiniSearch.loadJSON<Result>(
      (await searchIndexData.value[localeIndex.value]?.())?.default,
      {
        fields: ['title', 'titles', 'text'],
        storeFields: ['title', 'titles'],
        searchOptions: {
          fuzzy: 0.2,
          prefix: true,
          boost: { title: 4, text: 2, titles: 1 },
          ...(theme.value.search?.provider === 'local' &&
            theme.value.search.options?.miniSearch?.searchOptions)
        },
        ...(theme.value.search?.provider === 'local' &&
          theme.value.search.options?.miniSearch?.options)
      }
    )
  )
)

const disableQueryPersistence = computed(() => {
  return (
    theme.value.search?.provider === 'local' &&
    theme.value.search.options?.disableQueryPersistence === true
  )
})

const filterText = disableQueryPersistence.value
  ? ref('')
  : useSessionStorage('vitepress:local-search-filter', '')

const showDetailedList = useLocalStorage(
  'vitepress:local-search-detailed-list',
  theme.value.search?.provider === 'local' &&
    theme.value.search.options?.detailedView === true
)

const disableDetailedView = computed(() => {
  return (
    theme.value.search?.provider === 'local' &&
    (theme.value.search.options?.disableDetailedView === true ||
      theme.value.search.options?.detailedView === false)
  )
})

const buttonText = computed(() => {
  const options = theme.value.search?.options ?? theme.value.algolia

  return (
    options?.locales?.[localeIndex.value]?.translations?.button?.buttonText ??
    options?.translations?.button?.buttonText ??
    'Search docs'
  )
})

watchEffect(() => {
  if (disableDetailedView.value) {
    showDetailedList.value = false
  }
})

const results: Ref<(SearchResult & Result)[]> = shallowRef([])

// The sidebar is already ordered by the site author. Offer its first internal
// destinations while the index loads, without keeping a browsing history.
const { sidebar } = useSidebar()
const suggestions = getFlatSideBarLinks(sidebar.value)
  .filter(
    ({ link }) =>
      /^\/(?!\/)/.test(link) &&
      !isActive(vitePressData.page.value.relativePath, link)
  )
  .slice(0, 5)
  .map(({ link, text }) => ({
    id: normalizeLink(link),
    title: text,
    titles: []
  }))

const options = computed<(Result & { id: string })[]>(() =>
  filterText.value ? results.value : suggestions
)
const enableNoResults = ref(false)

watch(filterText, () => {
  results.value = []
  enableNoResults.value = false
})

const mark = computedAsync(async () => {
  if (!resultsEl.value) return
  return markRaw(new Mark(resultsEl.value))
}, null)

const cache = new LRUCache<string, Map<string, string>>(16) // 16 files

debouncedWatch(
  () => [searchIndex.value, filterText.value, showDetailedList.value] as const,
  async ([index, filterTextValue, showDetailedListValue], old, onCleanup) => {
    if (old?.[0] !== index) {
      // in case of hmr
      cache.clear()
    }

    let canceled = false
    onCleanup(() => {
      canceled = true
    })

    if (!index || !filterTextValue) return

    // Search
    results.value = index
      .search(filterTextValue)
      .slice(0, 16) as (SearchResult & Result)[]
    enableNoResults.value = true

    // Highlighting
    const mods = showDetailedListValue
      ? await Promise.all(results.value.map((r) => fetchExcerpt(r.id)))
      : []
    if (canceled || filterTextValue !== filterText.value) return
    for (const { id, mod } of mods) {
      const mapId = id.slice(0, id.indexOf('#'))
      let map = cache.get(mapId)
      if (map) continue
      map = new Map()
      cache.set(mapId, map)
      const comp = mod.default ?? mod
      if (comp?.render || comp?.setup) {
        const app = createApp(comp)
        // Silence warnings about missing components
        app.config.warnHandler = () => {}
        app.provide(dataSymbol, vitePressData)
        Object.defineProperties(app.config.globalProperties, {
          $frontmatter: {
            get() {
              return vitePressData.frontmatter.value
            }
          },
          $params: {
            get() {
              return vitePressData.page.value.params
            }
          }
        })
        const div = document.createElement('div')
        app.mount(div)
        const headings = div.querySelectorAll('h1, h2, h3, h4, h5, h6')
        headings.forEach((el) => {
          const href = el.querySelector('a')?.getAttribute('href')
          const anchor = href?.startsWith('#') && href.slice(1)
          if (!anchor) return
          let html = ''
          while ((el = el.nextElementSibling!) && !/^h[1-6]$/i.test(el.tagName))
            html += el.outerHTML
          map!.set(anchor, html)
        })
        app.unmount()
      }
      if (canceled || filterTextValue !== filterText.value) return
    }

    const terms = new Set<string>()

    results.value = results.value.map((r) => {
      const [id, anchor] = r.id.split('#')
      const map = cache.get(id)
      const text = map?.get(anchor) ?? ''
      for (const term in r.match) {
        terms.add(term)
      }
      return { ...r, text }
    })

    await nextTick()
    if (canceled || filterTextValue !== filterText.value) return

    if (!terms.size || !mark.value) return
    await new Promise((r) => {
      mark.value?.unmark({
        done: () => {
          mark.value?.markRegExp(formMarkRegex(terms), { done: r })
        }
      })
    })
    if (canceled || !el.value) return
    /* eslint-disable no-undef */
    const excerpts: NodeListOf<HTMLElementTagNameMap['div']> =
      el.value!.querySelectorAll('.result .excerpt')! ?? []
    excerpts.forEach((excerpt) => {
      excerpt
        .querySelector('mark[data-markjs="true"]')
        ?.scrollIntoView({ block: 'center' })
    })
    // FIXME: without this whole page scrolls to the bottom
    resultsEl.value?.firstElementChild?.scrollIntoView({ block: 'start' })
  },
  { debounce: 200, immediate: true }
)

async function fetchExcerpt(id: string) {
  const file = pathToFile(id.slice(0, id.indexOf('#')))
  try {
    if (!file) throw new Error(`Cannot find file for id: ${id}`)
    return { id, mod: await import(/*@vite-ignore*/ file) }
  } catch (e) {
    console.error(e)
    return { id, mod: {} }
  }
}

/* Search input focus */

const searchInput = ref<HTMLInputElement>()
const disableReset = computed(() => {
  return filterText.value?.length <= 0
})
function focusSearchInput(select = true) {
  searchInput.value?.focus()
  if (select) searchInput.value?.select()
}

/* Search keyboard selection */

const selectedIndex = ref(-1)
const disableMouseOver = ref(false)

watch(
  options,
  (items) => {
    selectedIndex.value = items.length ? 0 : -1
    if (resultsEl.value) resultsEl.value.scrollTop = 0
  },
  { immediate: true }
)

function moveSelection(step: number) {
  const count = options.value.length
  if (!count) return
  selectedIndex.value = (selectedIndex.value + step + count) % count
  disableMouseOver.value = true
  nextTick(() => {
    resultsEl.value
      ?.querySelector('.selected')
      ?.scrollIntoView({ block: 'nearest' })
  })
}

const router = useRouter()

function selectResult(event: KeyboardEvent) {
  if (event.isComposing) return
  event.preventDefault()
  const selected = options.value[selectedIndex.value]
  if (selected) {
    router.go(selected.id)
    emit('close')
  }
}

onKeyStroke('Escape', () => {
  emit('close')
})

// Translations
const defaultTranslations: { modal: ModalTranslations } = {
  modal: {
    displayDetails: 'Display detailed list',
    resetButtonTitle: 'Reset search',
    backButtonTitle: 'Close search',
    noResultsText: 'No results for',
    footer: {
      selectText: 'to select',
      selectKeyAriaLabel: 'enter',
      navigateText: 'to navigate',
      navigateUpKeyAriaLabel: 'up arrow',
      navigateDownKeyAriaLabel: 'down arrow',
      closeText: 'to close',
      closeKeyAriaLabel: 'escape'
    }
  }
}

const translate = createSearchTranslate(defaultTranslations)

// Back

onMounted(() => {
  // Prevents going to previous site
  window.history.pushState(null, '', null)
})

useEventListener('popstate', (event) => {
  event.preventDefault()
  emit('close')
})

/** Lock body */
const isLocked = useScrollLock(inBrowser ? document.body : null)

onMounted(() => {
  isLocked.value = true
})

onBeforeUnmount(() => {
  isLocked.value = false
})

function resetSearch() {
  filterText.value = ''
  nextTick().then(() => focusSearchInput(false))
}

function formMarkRegex(terms: Set<string>) {
  return new RegExp(
    [...terms]
      .sort((a, b) => b.length - a.length)
      .map((term) => `(${escapeRegExp(term)})`)
      .join('|'),
    'gi'
  )
}
</script>

<template>
  <Teleport to="body">
    <div
      ref="el"
      role="dialog"
      aria-modal="true"
      :aria-label="buttonText"
      class="VPLocalSearchBox"
    >
      <div class="backdrop" @click="$emit('close')" />

      <div class="shell">
        <form
          class="search-bar"
          @click.self="focusSearchInput(false)"
          @submit.prevent=""
        >
          <label
            :title="buttonText"
            id="localsearch-label"
            for="localsearch-input"
          >
            <span class="visually-hidden">{{ buttonText }}</span>
            <svg
              class="search-icon"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <g
                fill="none"
                stroke="currentColor"
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
              >
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21l-4.35-4.35" />
              </g>
            </svg>
          </label>
          <div class="search-actions before">
            <button
              class="back-button"
              type="button"
              :title="translate('modal.backButtonTitle')"
              @click="$emit('close')"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  fill="none"
                  stroke="currentColor"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M19 12H5m7 7l-7-7l7-7"
                />
              </svg>
            </button>
          </div>
          <input
            ref="searchInput"
            v-model="filterText"
            :placeholder="buttonText"
            id="localsearch-input"
            role="combobox"
            aria-autocomplete="list"
            aria-controls="localsearch-list"
            :aria-expanded="options.length > 0"
            :aria-activedescendant="
              selectedIndex >= 0
                ? `localsearch-item-${selectedIndex}`
                : undefined
            "
            autocomplete="off"
            spellcheck="false"
            @keydown.up.prevent="moveSelection(-1)"
            @keydown.down.prevent="moveSelection(1)"
            @keydown.enter="selectResult"
            class="search-input"
          />
          <div class="search-actions">
            <button
              v-if="!disableDetailedView"
              class="toggle-layout-button"
              type="button"
              :class="{ 'detailed-list': showDetailedList }"
              :title="translate('modal.displayDetails')"
              :aria-pressed="showDetailedList"
              @click="showDetailedList = !showDetailedList"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  fill="none"
                  stroke="currentColor"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M3 14h7v7H3zM3 3h7v7H3zm11 1h7m-7 5h7m-7 6h7m-7 5h7"
                />
              </svg>
            </button>

            <button
              class="clear-button"
              type="button"
              :disabled="disableReset"
              :title="translate('modal.resetButtonTitle')"
              @click="resetSearch"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  fill="none"
                  stroke="currentColor"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M20 5H9l-7 7l7 7h11a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2Zm-2 4l-6 6m0-6l6 6"
                />
              </svg>
            </button>
          </div>
        </form>

        <ul
          ref="resultsEl"
          id="localsearch-list"
          v-show="options.length"
          role="listbox"
          :aria-label="buttonText"
          class="results"
          @mousemove="disableMouseOver = false"
        >
          <li v-for="(p, index) in options" :key="p.id" role="presentation">
            <a
              :href="p.id"
              role="option"
              tabindex="-1"
              :id="`localsearch-item-${index}`"
              :aria-selected="selectedIndex === index"
              class="result"
              :class="{ selected: selectedIndex === index }"
              @mouseenter="!disableMouseOver && (selectedIndex = index)"
              @focusin="selectedIndex = index"
              @click="$emit('close')"
            >
              <div>
                <div class="titles">
                  <svg
                    v-if="!filterText"
                    aria-hidden="true"
                    width="16"
                    height="16"
                    viewBox="0 0 16 16"
                  >
                    <path
                      d="M3 1h7l3 3v11H3zM9 1v4h4M6 8h4m-4 3h4"
                      stroke="currentColor"
                      fill="none"
                      stroke-width="1.3"
                      stroke-linejoin="round"
                      stroke-linecap="round"
                    />
                  </svg>
                  <span v-else aria-hidden="true" class="title-icon">#</span>
                  <span
                    v-for="(t, index) in p.titles"
                    :key="index"
                    class="title"
                  >
                    <span class="text" v-html="t" />
                    <svg width="18" height="18" viewBox="0 0 24 24">
                      <path
                        fill="none"
                        stroke="currentColor"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="2"
                        d="m9 18l6-6l-6-6"
                      />
                    </svg>
                  </span>
                  <span class="title main">
                    <span class="text" v-html="p.title" />
                  </span>
                </div>

                <div v-if="showDetailedList && p.text" class="excerpt-wrapper">
                  <div v-if="p.text" class="excerpt" inert>
                    <div class="vp-doc" v-html="p.text" />
                  </div>
                  <div class="excerpt-gradient-bottom" />
                  <div class="excerpt-gradient-top" />
                </div>
              </div>
            </a>
          </li>
        </ul>
        <p
          v-if="filterText && !results.length && enableNoResults"
          class="no-results"
          role="status"
        >
          {{ translate('modal.noResultsText') }} "<strong>{{
            filterText
          }}</strong
          >"
        </p>

        <div class="search-keyboard-shortcuts">
          <span>
            <kbd>
              <svg
                role="img"
                :aria-label="translate('modal.footer.navigateUpKeyAriaLabel')"
                width="14"
                height="14"
                viewBox="0 0 24 24"
              >
                <path
                  fill="none"
                  stroke="currentColor"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M12 19V5m-7 7l7-7l7 7"
                />
              </svg>
            </kbd>
            <kbd>
              <svg
                role="img"
                :aria-label="translate('modal.footer.navigateDownKeyAriaLabel')"
                width="14"
                height="14"
                viewBox="0 0 24 24"
              >
                <path
                  fill="none"
                  stroke="currentColor"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M12 5v14m7-7l-7 7l-7-7"
                />
              </svg>
            </kbd>
            {{ translate('modal.footer.navigateText') }}
          </span>
          <span>
            <kbd>
              <svg
                role="img"
                :aria-label="translate('modal.footer.selectKeyAriaLabel')"
                width="14"
                height="14"
                viewBox="0 0 24 24"
              >
                <g
                  fill="none"
                  stroke="currentcolor"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                >
                  <path d="m9 10l-5 5l5 5" />
                  <path d="M20 4v7a4 4 0 0 1-4 4H4" />
                </g>
              </svg>
            </kbd>
            {{ translate('modal.footer.selectText') }}
          </span>
          <span>
            <kbd>
              <span aria-hidden="true">esc</span>
              <span class="visually-hidden">{{
                translate('modal.footer.closeKeyAriaLabel')
              }}</span>
            </kbd>
            {{ translate('modal.footer.closeText') }}
          </span>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.VPLocalSearchBox {
  position: fixed;
  z-index: 100;
  inset: 0;
  display: flex;
}

.backdrop {
  position: absolute;
  inset: 0;
  background: var(--vp-backdrop-bg-color);
  transition: opacity 0.5s;
}

.shell {
  position: relative;
  margin: var(--vp-space-64) auto;
  display: flex;
  flex-direction: column;
  background: var(--vp-local-search-bg);
  width: min(46rem, 100% - var(--vp-space-32));
  height: fit-content;
  max-height: calc(100dvh - var(--vp-space-128));
  border: 1px solid var(--vp-c-border);
  border-radius: var(--vp-radius-large);
  box-shadow: var(--vp-shadow-4);
  overflow: hidden;
}

.search-bar {
  display: flex;
  align-items: center;
  gap: var(--vp-space-8);
  border: 1px solid var(--vp-c-border);
  border-radius: var(--vp-radius-default);
  margin: var(--vp-space-12);
  padding: var(--vp-space-4) var(--vp-space-6);
  cursor: text;
}

.search-bar:has(.search-input:focus) {
  border-color: var(--vp-c-brand-1);
  outline: 1px solid var(--vp-c-brand-1);
}

/* The outer field supplies the focus ring. Keep buttons individually focusable. */
.search-bar:has(.search-input:focus) .search-input:focus-visible {
  outline: none;
}

.search-icon {
  margin-inline-start: var(--vp-space-4);
  color: var(--vp-c-text-2);
}

.search-input {
  flex: 1;
  min-width: 0;
  font-size: var(--vp-font-size-md);
  font-family: inherit;
}

.search-input::placeholder {
  color: var(--vp-c-text-2);
}

.search-actions {
  display: flex;
  gap: var(--vp-space-4);
}

.search-actions button {
  display: grid;
  place-items: center;
  width: var(--vp-nav-control-height);
  height: var(--vp-nav-control-height);
  border-radius: var(--vp-radius-default);
  color: var(--vp-c-text-2);
}

.search-actions button:not([disabled]):hover,
.toggle-layout-button.detailed-list {
  background-color: var(--vp-c-default-soft);
  color: var(--vp-c-text-1);
}

.search-actions button:disabled {
  opacity: 0.4;
}

.search-keyboard-shortcuts {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--vp-space-16);
  font-size: var(--vp-font-size-xs);
  color: var(--vp-c-text-2);
  border-top: 1px solid var(--vp-c-divider);
  padding: var(--vp-space-12) var(--vp-space-16);
  background: var(--vp-c-bg-soft);
}

.search-keyboard-shortcuts > span {
  display: flex;
  align-items: center;
  gap: var(--vp-space-4);
}

.search-keyboard-shortcuts kbd {
  display: grid;
  place-items: center;
  min-width: var(--vp-space-20);
  height: var(--vp-space-20);
  line-height: 1;
  padding-inline: var(--vp-space-4);
  background: var(--vp-c-bg);
  border: 1px solid var(--vp-c-border);
  border-radius: var(--vp-radius-small);
  font-family: var(--vp-font-family-base);
}

@media (min-width: 768px) {
  .search-actions.before {
    display: none;
  }
}

@media (max-width: 767px), (max-height: 420px) {
  .shell {
    margin: 0;
    width: 100%;
    height: 100dvh;
    max-height: none;
    border: 0;
    border-radius: 0;
  }

  .search-icon,
  .search-keyboard-shortcuts {
    display: none;
  }

  .search-actions.before {
    display: flex;
  }
}

.results {
  display: flex;
  flex-direction: column;
  gap: var(--vp-space-2);
  overflow: hidden auto;
  overscroll-behavior: contain;
  padding: 0 var(--vp-space-8) var(--vp-space-8);
}

.result {
  display: block;
  border-radius: var(--vp-radius-default);
  border: 1px solid transparent;
  padding: var(--vp-space-8) var(--vp-space-12);
  line-height: var(--vp-space-20);
  font-size: var(--vp-font-size-sm);
  background-color: var(--vp-local-search-result-bg);
}

.result.selected {
  --vp-local-search-result-bg: var(--vp-local-search-result-selected-bg);
  border-color: var(--vp-local-search-result-selected-border);
}

.titles,
.title {
  display: flex;
  align-items: center;
  gap: var(--vp-space-4);
}

.titles {
  flex-wrap: wrap;
  gap: var(--vp-space-8);
  color: var(--vp-c-text-2);
}

.title {
  min-width: 0;
  overflow-wrap: anywhere;
}

.title.main {
  font-weight: 600;
  color: var(--vp-c-text-1);
}

.excerpt-wrapper {
  position: relative;
}

.excerpt {
  pointer-events: none;
  max-height: 140px;
  overflow: hidden;
  position: relative;
  margin-top: var(--vp-space-4);
}

.excerpt :deep(*) {
  font-size: 0.8rem !important;
  line-height: 130% !important;
}

.titles :deep(mark),
.excerpt :deep(mark) {
  background-color: var(--vp-local-search-highlight-bg);
  color: var(--vp-local-search-highlight-text);
  border-radius: 2px;
  padding: 0 2px;
}

.excerpt :deep(.vp-code-group) .tabs {
  display: none;
}

.excerpt :deep(.vp-code-group) div[class*='language-'] {
  border-radius: 8px !important;
}

.excerpt-gradient-bottom {
  position: absolute;
  bottom: -1px;
  left: 0;
  width: 100%;
  height: 8px;
  background: linear-gradient(transparent, var(--vp-local-search-result-bg));
  z-index: 1000;
}

.excerpt-gradient-top {
  position: absolute;
  top: -1px;
  left: 0;
  width: 100%;
  height: 8px;
  background: linear-gradient(var(--vp-local-search-result-bg), transparent);
  z-index: 1000;
}

.no-results {
  font-size: var(--vp-font-size-sm);
  padding: var(--vp-space-24);
  text-align: center;
  overflow-wrap: anywhere;
  overflow-y: auto;
}

svg {
  flex: none;
}
</style>
