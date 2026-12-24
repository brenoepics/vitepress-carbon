import type { CarbonTheme } from '../CarbonTheme.js'
import {
  computed,
  onMounted,
  onUnmounted,
  ref,
  watch,
  watchEffect,
  type ComputedRef,
  type Ref
} from 'vue'
import {
  hasActiveLink as containsActiveLink,
  isSidebarLinkActive
} from '../support/sidebar.js'
import { useData } from './data.js'
import { useLayout } from './layout.js'

export interface SidebarControl {
  collapsed: Ref<boolean>
  collapsible: ComputedRef<boolean>
  isLink: ComputedRef<boolean>
  isActiveLink: Ref<boolean>
  hasActiveLink: ComputedRef<boolean>
  hasChildren: ComputedRef<boolean>
  toggle(): void
}

export const useSidebar = useLayout

/**
 * a11y: cache the element that opened the Sidebar (the menu button) then
 * focus that button again when Menu is closed with Escape key.
 */
export function useCloseSidebarOnEscape(
  isOpen: Ref<boolean>,
  close: () => void
) {
  let triggerElement: HTMLButtonElement | undefined

  watchEffect(() => {
    triggerElement = isOpen.value
      ? (document.activeElement as HTMLButtonElement)
      : undefined
  })

  onMounted(() => {
    window.addEventListener('keyup', onEscape)
  })

  onUnmounted(() => {
    window.removeEventListener('keyup', onEscape)
  })

  function onEscape(e: KeyboardEvent) {
    if (e.key === 'Escape' && isOpen.value) {
      close()
      triggerElement?.focus()
    }
  }
}

export function useSidebarControl(
  item: ComputedRef<CarbonTheme.SidebarItem>
): SidebarControl {
  const { page } = useData()

  const collapsed = ref(false)

  const collapsible = computed(() => {
    return item.value.collapsed != null
  })

  const isLink = computed(() => {
    return !!item.value.link
  })

  const { hash } = useLayout()
  const isActiveLink = computed(() =>
    isSidebarLinkActive(page.value.relativePath, item.value.link, hash.value)
  )

  const hasActiveLink = computed(
    () =>
      isActiveLink.value ||
      (!!item.value.items &&
        containsActiveLink(
          page.value.relativePath,
          item.value.items,
          hash.value
        ))
  )

  const hasChildren = computed(() => !!item.value.items?.length)

  watch(
    [item, hasActiveLink, () => collapsible.value && page.value.relativePath],
    ([entry, active], [previous]) => {
      if (active) collapsed.value = false
      else if (entry !== previous) collapsed.value = !!entry.collapsed
    },
    { immediate: true }
  )

  function toggle() {
    if (collapsible.value) {
      collapsed.value = !collapsed.value
    }
  }

  return {
    collapsed,
    collapsible,
    isLink,
    isActiveLink,
    hasActiveLink,
    hasChildren,
    toggle
  }
}
