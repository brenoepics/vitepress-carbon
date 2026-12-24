<script lang="ts" setup>
/* eslint-disable @typescript-eslint/no-explicit-any, no-undef */
import '@docsearch/css'
import { onKeyStroke } from '@vueuse/core'
import {
  defineAsyncComponent,
  inject,
  onMounted,
  onUnmounted,
  ref,
  watch
} from 'vue'
import type { CarbonTheme } from '../CarbonTheme.js'
import { useData } from '../composables/data'
import VPNavBarSearchButton from './VPNavBarSearchButton.vue'

const VPLocalSearchBox = __VP_LOCAL_SEARCH__
  ? defineAsyncComponent(() => import('./VPLocalSearchBox.vue'))
  : () => null

const VPAlgoliaSearchBox = __ALGOLIA__
  ? defineAsyncComponent(() => import('./VPAlgoliaSearchBox.vue'))
  : () => null

const { theme } = useData()

// to avoid loading the docsearch js upfront (which is more than 1/3 of the
// payload), we delay initializing it until the user has actually clicked or
// hit the hotkey to invoke it.
const loaded = ref(false)
const actuallyLoaded = ref(false)

const preconnect = () => {
  const id = 'VPAlgoliaPreconnect'

  const rIC = window.requestIdleCallback || setTimeout
  rIC(() => {
    const preconnect = document.createElement('link')
    preconnect.id = id
    preconnect.rel = 'preconnect'
    preconnect.href = `https://${
      ((theme.value.search?.options as CarbonTheme.AlgoliaSearchOptions) ??
        theme.value.algolia)!.appId
    }-dsn.algolia.net`
    preconnect.crossOrigin = ''
    document.head.appendChild(preconnect)
  })
}

onMounted(() => {
  if (!__ALGOLIA__) {
    return
  }

  preconnect()

  const handleSearchHotKey = (event: KeyboardEvent) => {
    if (
      (event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey)) ||
      (!isEditingContent(event) && event.key === '/')
    ) {
      event.preventDefault()
      load()
      remove()
    }
  }

  const remove = () => {
    window.removeEventListener('keydown', handleSearchHotKey)
  }

  window.addEventListener('keydown', handleSearchHotKey)

  onUnmounted(remove)
})

function load() {
  if (!loaded.value) {
    loaded.value = true
    setTimeout(poll, 16)
  }
}

function poll() {
  // programmatically open the search box after initialize
  const e = new Event('keydown') as any

  e.key = 'k'
  e.metaKey = true

  window.dispatchEvent(e)

  setTimeout(() => {
    if (!document.querySelector('.DocSearch-Modal')) {
      poll()
    }
  }, 16)
}

function isEditingContent(event: KeyboardEvent): boolean {
  const element = event.target as HTMLElement
  const tagName = element.tagName

  return (
    element.isContentEditable ||
    tagName === 'INPUT' ||
    tagName === 'SELECT' ||
    tagName === 'TEXTAREA'
  )
}

// Local search

const showSearch = ref(false)
const closeScreen = inject<() => void>('close-screen')

watch(showSearch, (open) => {
  if (open) closeScreen?.()
})

if (__VP_LOCAL_SEARCH__) {
  onKeyStroke('k', (event) => {
    if ((event.ctrlKey || event.metaKey) && !event.defaultPrevented) {
      event.preventDefault()
      showSearch.value = true
    }
  })

  onKeyStroke('/', (event) => {
    if (!event.defaultPrevented && !isEditingContent(event)) {
      event.preventDefault()
      showSearch.value = true
    }
  })
}

let provider: string
if (__VP_LOCAL_SEARCH__) {
  provider = __ALGOLIA__ ? 'algolia' : 'local'
} else {
  provider = __ALGOLIA__ ? 'algolia' : ''
}
</script>

<template>
  <div class="VPNavBarSearch" v-if="provider">
    <template v-if="provider === 'local'">
      <VPLocalSearchBox v-if="showSearch" @close="showSearch = false" />

      <div id="local-search">
        <VPNavBarSearchButton @click="showSearch = true" />
      </div>
    </template>

    <template v-else-if="provider === 'algolia'">
      <VPAlgoliaSearchBox
        v-if="loaded"
        :algolia="theme.search?.options ?? theme.algolia"
        @vue:beforeMount="actuallyLoaded = true"
      />

      <div v-if="!actuallyLoaded" id="docsearch">
        <VPNavBarSearchButton @click="load" />
      </div>
    </template>
  </div>
</template>

<style>
.VPNavBarSearch {
  display: flex;
  align-items: center;
  flex-shrink: 0;
}

@media (min-width: 768px) {
  .VPNavBarSearch {
    /* Take the slack in the nav row so the button reads as an input field
       rather than collapsing to its label width. */
    flex: 1 1 10rem;
    justify-content: flex-end;
    min-width: 7rem;
    padding-inline-start: var(--vp-space-8);
  }
}

#docsearch,
#local-search {
  display: flex;
  max-width: 100%;
}

@media (min-width: 768px) {
  #docsearch,
  #local-search {
    width: 100%;
    /* Wide enough to read as an input, narrow enough that it doesn't become
       the visual anchor of the row on large screens. */
    max-width: 20rem;
  }
}

.VPNavBarSearch .DocSearch {
  --docsearch-search-button-background: transparent;
  --docsearch-key-background: transparent;
}

.VPNavBarSearch .DocSearch-Button {
  background-color: transparent;
}

.dark .DocSearch-Footer {
  border-top: 1px solid var(--vp-c-divider);
}

.DocSearch-Form {
  border: 1px solid var(--color-action-list-item-default-active-border);
  background-color: transparent;
}

.dark .DocSearch-Form {
  background-color: transparent;
}

.DocSearch-Screen-Icon > svg {
  margin: auto;
}
</style>
