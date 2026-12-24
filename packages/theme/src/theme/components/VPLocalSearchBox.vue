<script lang="ts" setup>
import { useBodyScrollLock } from '../composables/scroll-lock'
import localSearchIndex from '@localSearchIndex'
import {
  computedAsync,
  onKeyStroke,
  useEventListener,
  useLocalStorage,
  useSessionStorage
} from '@vueuse/core'
import { useFocusTrap } from '@vueuse/integrations/useFocusTrap'
import type { SearchResult } from 'minisearch'
import {
  loadIndex,
  termsPattern,
  highlight,
  plainTitle,
  pageText,
  sectionText,
  excerpt,
  resultUrl
} from '../support/local-search'
import { dataSymbol, useRouter } from 'vitepress'
import {
  computed,
  createApp,
  nextTick,
  onMounted,
  ref,
  shallowRef,
  watch
} from 'vue'
import { isActive } from '../../shared'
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
  id: string
  title: string
  titles: string[]
}

const vitePressData = useData()
useFocusTrap(el, {
  immediate: true,
  initialFocus: '#localsearch-input',
  delayInitialFocus: false,
  escapeDeactivates: false,
  onPostActivate: () => focusSearchInput()
})
const { localeIndex, theme } = vitePressData
const settings = computed(() => {
  const search = theme.value.search
  const config = search?.provider === 'local' ? search.options : undefined
  const locale = config?.locales?.[localeIndex.value]
  return {
    ...config,
    ...locale,
    baseIndex: config?.miniSearch,
    localIndex: locale?.miniSearch
  }
})
const loadingIndex = ref(false)
const searching = ref(false)
const loadingDetails = ref(false)
const busy = computed(
  () => loadingIndex.value || searching.value || loadingDetails.value
)
const searchIndex = computedAsync(
  async () => {
    try {
      return await loadIndex(
        searchIndexData.value[localeIndex.value],
        settings.value.baseIndex,
        settings.value.localIndex
      )
    } catch {
      // An unavailable locale index must not prevent the user from navigating.
      return null
    }
  },
  null,
  loadingIndex
)

const filterText = settings.value.disableQueryPersistence
  ? ref('')
  : useSessionStorage('vitepress:local-search-filter', '')
const query = computed(() => filterText.value.trim())
const detailed = useLocalStorage(
  'vitepress:local-search-detailed-list',
  settings.value.detailedView === true
)
const disableDetailedView = computed(
  () =>
    settings.value.disableDetailedView === true ||
    settings.value.detailedView === false
)
const showDetailedList = computed(
  () => !disableDetailedView.value && detailed.value
)

const buttonText = computed(() => {
  const options = theme.value.search?.options ?? theme.value.algolia

  return (
    options?.locales?.[localeIndex.value]?.translations?.button?.buttonText ??
    options?.translations?.button?.buttonText ??
    'Search docs'
  )
})

const results = shallowRef<Result[]>([])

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
    title: highlight(plainTitle(text)),
    titles: []
  }))

const options = computed(() => (query.value ? results.value : suggestions))
const details = shallowRef<Map<string, string>>(new Map())
const cache = new LRUCache<string, Map<string, string>>(16)
let pattern: RegExp | undefined

// Changing the layout or moving the selection never runs another search.
watch(
  [searchIndex, query],
  ([index, value], old, onCleanup) => {
    if (index !== old?.[0]) cache.clear()
    results.value = []
    if (!index || !value) return
    searching.value = true
    const timer = setTimeout(() => {
      const hits = index.search(value).slice(0, 16) as (SearchResult & Result)[]
      pattern = termsPattern(
        new Set(hits.flatMap((hit) => Object.keys(hit.match)))
      )
      results.value = hits.map((hit) => {
        const title = plainTitle(hit.title)
        const titles = hit.titles.map(plainTitle)
        return {
          id: resultUrl(hit.id),
          title: highlight(title, pattern),
          titles: titles.map((text) => highlight(text, pattern))
        }
      })
      searching.value = false
    }, 160)
    onCleanup(() => {
      clearTimeout(timer)
      searching.value = false
    })
  },
  { immediate: true }
)

watch([results, showDetailedList], async ([items, enabled], _, onCleanup) => {
  details.value = new Map()
  if (!enabled || !items.length) return
  const controller = new AbortController()
  const { signal } = controller
  loadingDetails.value = true
  onCleanup(() => {
    controller.abort()
    loadingDetails.value = false
  })
  const paths = new Set(items.map((item) => item.id.split('#')[0]))
  await Promise.all(
    [...paths].map(async (path) => {
      if (cache.get(path)) return
      try {
        const sections = import.meta.env.DEV
          ? await devPageText(path, signal)
          : await pageText(path, signal)
        if (!signal.aborted) cache.set(path, sections)
      } catch {
        // Excerpts are optional. Keep the matching links usable on network errors.
      }
    })
  )
  if (signal.aborted) return
  const excerpts = new Map<string, string>()
  for (const { id } of items) {
    const [path, anchor = ''] = id.split('#')
    const text = cache.get(path)?.get(anchor)
    if (text) excerpts.set(id, excerpt(text, pattern))
  }
  details.value = excerpts
  loadingDetails.value = false
})

// VitePress's development server sends a shell without server-rendered content.
async function devPageText(path: string, signal: AbortSignal) {
  if (new URL(path, location.href).origin !== location.origin)
    return new Map<string, string>()
  const file = pathToFile(path)
  if (!file) return new Map<string, string>()
  const mod = await import(/* @vite-ignore */ file)
  signal.throwIfAborted()
  const app = createApp(mod.default)
  app.config.warnHandler = () => {}
  app.provide(dataSymbol, vitePressData)
  app.config.globalProperties.$frontmatter = mod.__pageData?.frontmatter
  app.config.globalProperties.$params = mod.__pageData?.params
  const root = document.createElement('div')
  try {
    app.mount(root)
    return sectionText(root)
  } finally {
    app.unmount()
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

watch(
  options,
  (items) => {
    selectedIndex.value = items.length ? 0 : -1
    if (resultsEl.value) resultsEl.value.scrollTop = 0
  },
  { immediate: true }
)

function navigate(event: KeyboardEvent) {
  if (event.isComposing || event.altKey || event.shiftKey || event.metaKey)
    return
  const mac =
    event.ctrlKey && document.documentElement.classList.contains('mac')
  if (event.key === 'ArrowUp' || (mac && event.key.toLowerCase() === 'p'))
    moveSelection(-1)
  else if (
    event.key === 'ArrowDown' ||
    (mac && event.key.toLowerCase() === 'n')
  )
    moveSelection(1)
  else return
  event.preventDefault()
}

function moveSelection(step: number) {
  const count = options.value.length
  if (!count) return
  selectedIndex.value = (selectedIndex.value + step + count) % count
  nextTick(scrollToSelection)
}

function scrollToSelection() {
  resultsEl.value
    ?.querySelector('.selected')
    ?.scrollIntoView({ block: 'nearest' })
}

// Inserting or removing snippets above the active option can push it out of
// view. Keep the selected row in view without resetting keyboard selection.
watch(details, scrollToSelection, { flush: 'post' })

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

onKeyStroke('Escape', (event) => {
  if (event.isComposing) return
  event.preventDefault()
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
const isLocked = useBodyScrollLock()

onMounted(() => {
  isLocked.value = true
})

function toggleDetails() {
  detailed.value = !detailed.value
  focusSearchInput(false)
}

function resetSearch() {
  filterText.value = ''
  nextTick().then(() => focusSearchInput(false))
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
      @keydown="navigate"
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
            type="search"
            autocapitalize="off"
            autocorrect="off"
            enterkeyhint="go"
            maxlength="64"
            autocomplete="off"
            spellcheck="false"
            @keydown.enter="selectResult"
            class="search-input"
          />
          <div class="search-actions">
            <span
              v-if="busy"
              class="search-loading"
              role="status"
              aria-label="Loading search results"
            />
            <button
              v-if="!disableDetailedView"
              class="toggle-layout-button"
              type="button"
              :class="{ 'detailed-list': showDetailedList }"
              :title="translate('modal.displayDetails')"
              :aria-pressed="showDetailedList"
              @click="toggleDetails"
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
          :aria-busy="busy"
        >
          <li
            v-for="(p, index) in options"
            :key="p.id"
            role="presentation"
            v-memo="[p, selectedIndex === index, details.get(p.id)]"
          >
            <a
              :href="p.id"
              role="option"
              tabindex="-1"
              :id="`localsearch-item-${index}`"
              :aria-selected="selectedIndex === index"
              class="result"
              :class="{ selected: selectedIndex === index }"
              @mousemove="selectedIndex = index"
              @focusin="selectedIndex = index"
              @click="$emit('close')"
            >
              <div>
                <div class="titles">
                  <svg
                    v-if="!query"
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
                    <span class="text" dir="auto" v-html="t" />
                    <svg
                      aria-hidden="true"
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                    >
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
                    <span class="text" dir="auto" v-html="p.title" />
                  </span>
                </div>

                <div
                  v-if="details.has(p.id)"
                  class="excerpt"
                  aria-hidden="true"
                  dir="auto"
                  inert
                  v-html="details.get(p.id)"
                />
              </div>
            </a>
          </li>
        </ul>
        <p
          v-if="query && !results.length && !busy"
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

.excerpt {
  margin-top: var(--vp-space-4);
  color: var(--vp-c-text-2);
  overflow-wrap: anywhere;
  font-size: var(--vp-font-size-sm);
}

.search-input::-webkit-search-cancel-button {
  display: none;
}

.search-loading {
  align-self: center;
  inline-size: var(--vp-space-16);
  block-size: var(--vp-space-16);
  border: var(--vp-space-2) solid var(--vp-c-divider);
  border-inline-start-color: var(--vp-c-text-2);
  border-radius: 50%;
}

@media (prefers-reduced-motion: no-preference) {
  .search-loading {
    animation: spin 0.8s linear infinite;
  }
}

@keyframes spin {
  to {
    transform: rotate(1turn);
  }
}

.titles :deep(mark),
.excerpt :deep(mark) {
  background-color: var(--vp-local-search-highlight-bg);
  color: var(--vp-local-search-highlight-text);
  border-radius: 2px;
  padding: 0 2px;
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
