<script lang="ts" setup>
/* eslint-disable no-undef -- VitePress search flags are replaced at build time. */
import { onKeyStroke } from '@vueuse/core'
import { computed, defineAsyncComponent, inject, ref } from 'vue'
import { useData } from '../composables/data'
import { useLayout } from '../composables/layout'
import VPNavBarSearchButton from './VPNavBarSearchButton.vue'

const VPLocalSearchBox = __VP_LOCAL_SEARCH__
  ? defineAsyncComponent(() => import('./VPLocalSearchBox.vue'))
  : () => null

const VPAlgoliaSearchBox = __ALGOLIA__
  ? defineAsyncComponent(() => import('./VPAlgoliaSearchBox.vue'))
  : () => null

const { theme } = useData()
const algolia = computed(() => {
  if (!__ALGOLIA__) return undefined
  const search = theme.value.search
  return search?.provider === 'algolia' ? search.options : theme.value.algolia
})
const showSearch = ref(false)
const local = __VP_LOCAL_SEARCH__ && !__ALGOLIA__
const closeScreen = inject<() => void>('close-screen', () => {})

const { close: closeSidebar } = useLayout()

function closeDrawers() {
  closeScreen()
  closeSidebar()
}

function open() {
  closeDrawers()
  showSearch.value = true
}

if (local) {
  onKeyStroke(['k', 'K', '/'], (event) => {
    if (event.defaultPrevented || event.isComposing || event.altKey) return
    if (event.key === '/') {
      const target = event.target
      if (
        event.ctrlKey ||
        event.metaKey ||
        (target instanceof HTMLElement &&
          (target.isContentEditable ||
            target.matches('input, select, textarea')))
      )
        return
    } else if (!(event.ctrlKey || event.metaKey)) return
    event.preventDefault()
    open()
  })
}
</script>

<template>
  <div v-if="local || algolia" class="VPNavBarSearch">
    <template v-if="local">
      <VPLocalSearchBox v-if="showSearch" @close="showSearch = false" />
      <div id="local-search">
        <VPNavBarSearchButton @click="open" />
      </div>
    </template>
    <VPAlgoliaSearchBox
      v-else-if="algolia"
      :algolia="algolia"
      @open="closeDrawers"
    />
  </div>
</template>

<style>
.VPNavBarSearch {
  display: flex;
  align-items: center;
  flex-shrink: 0;
  gap: var(--vp-space-8);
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
