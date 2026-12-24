import { computed, onUnmounted, ref, watch } from 'vue'
import { useRoute, type PageData } from 'vitepress'
import type { CarbonTheme } from '../CarbonTheme.js'
import { isActive } from '../../shared.js'
import { useData } from './data.js'
import { hashRef } from './hash.js'

export function useNav() {
  const isScreenOpen = ref(false)

  function openScreen() {
    isScreenOpen.value = true
    window.addEventListener('resize', closeScreenOnTabletWindow)
  }

  function closeScreen() {
    isScreenOpen.value = false
    window.removeEventListener('resize', closeScreenOnTabletWindow)
  }

  function toggleScreen() {
    if (isScreenOpen.value) {
      closeScreen()
    } else {
      openScreen()
    }
  }

  /**
   * Close screen when the user resizes the window wider than tablet size.
   */
  function closeScreenOnTabletWindow() {
    if (window.innerWidth >= 768) closeScreen()
  }

  onUnmounted(closeScreen)

  const route = useRoute()
  watch(() => route.path, closeScreen)

  return {
    isScreenOpen,
    openScreen,
    closeScreen,
    toggleScreen
  }
}

export function useAppearanceSwitch() {
  const { site } = useData()
  return computed(() => {
    const mode: unknown = site.value.appearance
    return !!mode && mode !== 'force-dark' && mode !== 'force-auto'
  })
}

function resolveLink(item: CarbonTheme.NavItemWithLink, page: PageData) {
  return typeof item.link === 'function' ? item.link(page) : item.link
}

function useNavMatch() {
  const route = useRoute()
  return (path: string, match?: string) => {
    const hash = 'hash' in route ? route.hash : hashRef.value
    if (match) return isActive(route.data.relativePath, match, true)
    // Browsers omit scroll-to-text directives from location.hash.
    const anchor = path.indexOf('#')
    if (anchor === -1) return isActive(route.data.relativePath, path)
    return (
      isActive(route.data.relativePath, path.slice(0, anchor)) &&
      hash === path.slice(anchor).split(':~:', 1)[0]
    )
  }
}

export function useNavItemLink(item: () => CarbonTheme.NavItemWithLink) {
  const { page } = useData()
  const matches = useNavMatch()
  const href = computed(() => resolveLink(item(), page.value))
  const current = computed(() => matches(href.value))
  const active = computed(() =>
    item().activeMatch ? matches(href.value, item().activeMatch) : current.value
  )
  return { href, current, active }
}

export function useActiveNavGroup(
  group: () => CarbonTheme.NavItemWithChildren
) {
  const { page } = useData()
  const matches = useNavMatch()
  function isChildActive(item: CarbonTheme.NavItem): boolean {
    if ('component' in item) return false
    if ('link' in item)
      return matches(resolveLink(item, page.value), item.activeMatch)
    return item.items.some(isChildActive)
  }
  return computed(() =>
    group().activeMatch
      ? matches('', group().activeMatch)
      : group().items.some(isChildActive)
  )
}
