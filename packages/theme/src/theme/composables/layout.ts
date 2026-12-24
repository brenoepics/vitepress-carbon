import { createInjectionState, useMediaQuery } from '@vueuse/core'
import { onContentUpdated } from 'vitepress'
import {
  computed,
  onMounted,
  ref,
  shallowReadonly,
  shallowRef,
  watch
} from 'vue'
import { inBrowser } from '../../shared.js'
import {
  getSidebarGroups,
  getSidebarSource,
  resolveSidebar
} from '../support/sidebar.js'
import { useData } from './data.js'
import { hashRef } from './hash.js'
import { getHeaders, initialHeaders, type MenuItem } from './outline.js'

// Updating a component inside Content can itself trigger onContentUpdated.
// Preserve the previous array if both the structure and DOM nodes are intact.
function sameHeaders(a: MenuItem[], b: MenuItem[]): boolean {
  return (
    a.length === b.length &&
    a.every((item, index) => {
      const next = b[index]
      return (
        item.element === next.element &&
        item.link === next.link &&
        item.title === next.title &&
        item.level === next.level &&
        (item.children === next.children ||
          sameHeaders(item.children ?? [], next.children ?? []))
      )
    })
  )
}

function createLayout() {
  const { frontmatter, page, theme } = useData()
  const isDesktop = useMediaQuery('(min-width: 960px)')
  const isHome = computed(
    () => !!(frontmatter.value.isHome ?? frontmatter.value.layout === 'home')
  )

  // Reuse the tree while navigating within a section. Normalization only
  // depends on the matching config, not on each individual page.
  const source = computed(() =>
    getSidebarSource(theme.value.sidebar, page.value.relativePath)
  )
  const sidebar = computed(() => resolveSidebar(source.value))
  const hasSidebar = computed(
    () =>
      !isHome.value &&
      frontmatter.value.sidebar !== false &&
      sidebar.value.length > 0
  )
  const sidebarGroups = computed(() =>
    hasSidebar.value ? getSidebarGroups(sidebar.value) : []
  )
  const isSidebarEnabled = computed(() => hasSidebar.value && isDesktop.value)

  const aside = computed(
    () => frontmatter.value.aside ?? theme.value.aside ?? true
  )
  const hasAside = computed(() => !isHome.value && !!aside.value)
  const leftAside = computed(() => hasAside.value && aside.value === 'left')

  const outline = computed(() =>
    isHome.value ? false : (frontmatter.value.outline ?? theme.value.outline)
  )
  const headers = shallowRef<MenuItem[]>(
    initialHeaders(page.value.headers ?? [], outline.value)
  )
  const hasLocalNav = computed(() => headers.value.length > 0)

  const isOpen = ref(false)
  const mounted = ref(false)
  const hash = computed(() => (mounted.value ? hashRef.value : ''))
  if (inBrowser) {
    onMounted(() => {
      mounted.value = true
    })
    const path = () => page.value.relativePath
    watch(path, () => {
      hashRef.value = location.hash
    })

    // VitePress can signal unmount, mount and frontmatter updates in one
    // navigation. Read the settled DOM once, including custom layouts that
    // omit Content and therefore have no headers.
    const revision = ref(0)
    function refresh() {
      revision.value++
    }
    onContentUpdated(refresh)
    watch([path, outline], refresh, { flush: 'post' })
    watch(
      revision,
      () => {
        const next = getHeaders(outline.value)
        if (!sameHeaders(headers.value, next)) headers.value = next
      },
      { flush: 'post' }
    )
  }

  return {
    isHome,
    sidebar,
    sidebarGroups,
    hasSidebar,
    isSidebarEnabled,
    hasAside,
    leftAside,
    headers: shallowReadonly(headers),
    hasLocalNav,
    hash,
    isOpen,
    open: () => {
      isOpen.value = true
    },
    close: () => {
      isOpen.value = false
    },
    toggle: () => {
      isOpen.value = !isOpen.value
    }
  }
}

export type CarbonLayout = ReturnType<typeof createLayout>
const [provideLayout, injectLayout] = createInjectionState(createLayout)

/** Share state within one layout, including custom wrappers and their slots.
 * Creating it per component tree keeps server renders isolated. */
export function useLayout(): CarbonLayout {
  return injectLayout() ?? provideLayout()
}
