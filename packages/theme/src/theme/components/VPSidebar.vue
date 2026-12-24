<script lang="ts" setup>
import { useScrollLock } from '@vueuse/core'
import { useFocusTrap } from '@vueuse/integrations/useFocusTrap'
import { inBrowser } from 'vitepress'
import { ref, watch } from 'vue'
import { useData } from '../composables/data'
import { useSidebar } from '../composables/sidebar'
import VPSidebarItem from './VPSidebarItem.vue'

const { theme } = useData()
const { sidebarGroups, hasSidebar, isSidebarEnabled } = useSidebar()
const props = defineProps<{ open: boolean }>()
const emit = defineEmits<(e: 'close') => void>()

const navEl = ref<HTMLElement>()
const isLocked = useScrollLock(inBrowser ? document.body : null)
const { activate, deactivate } = useFocusTrap(navEl, {
  allowOutsideClick: true,
  fallbackFocus: '#VPSidebarNav'
})

// Leaving the mobile layout must release the backdrop and body scroll lock.
watch(isSidebarEnabled, (desktop) => {
  if (desktop && props.open) emit('close')
})

watch(
  [() => props.open, navEl],
  ([open, el]) => {
    isLocked.value = open && !!el
    if (isLocked.value) activate()
    else deactivate()
  },
  { flush: 'post' }
)

function onClick(event: MouseEvent) {
  if (props.open && (event.target as Element).closest('a[href]')) emit('close')
}
</script>

<template>
  <aside
    v-if="hasSidebar"
    class="VPSidebar"
    :class="{ open }"
    :role="open ? 'dialog' : undefined"
    :aria-modal="open || undefined"
    :aria-labelledby="open ? 'sidebar-aria-label' : undefined"
    ref="navEl"
    @click.stop="onClick"
  >
    <nav
      class="nav"
      id="VPSidebarNav"
      aria-labelledby="sidebar-aria-label"
      tabindex="-1"
    >
      <span class="visually-hidden" id="sidebar-aria-label">
        Sidebar Navigation
      </span>

      <div v-if="open" class="drawer-header">
        {{ theme.sidebarMenuLabel || 'Menu' }}
        <button type="button" aria-label="Close menu" @click="$emit('close')">
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
            <path
              d="M3 3l10 10M13 3L3 13"
              stroke="currentColor"
              stroke-width="1.5"
              stroke-linecap="round"
            />
          </svg>
        </button>
      </div>

      <slot name="sidebar-nav-before" />

      <div
        v-for="(item, index) in sidebarGroups"
        :key="item.link ?? item.text ?? index"
        class="group"
      >
        <VPSidebarItem :item="item" :depth="0" />
      </div>

      <slot name="sidebar-nav-after" />
    </nav>
  </aside>
</template>

<style scoped>
.VPSidebar {
  position: fixed;
  top: var(--vp-layout-top-height, 0px);
  bottom: 0;
  left: 0;
  z-index: var(--vp-z-index-sidebar);
  width: min(20rem, 100vw - var(--vp-space-48));
  background-color: var(--vp-sidebar-bg-color);
  visibility: hidden;
  overflow: hidden auto;
  transform: translateX(-100%);
  transition:
    visibility 0.2s,
    transform 0.2s ease;
  overscroll-behavior: contain;
}

.VPSidebar.open {
  transition-property: transform;
  visibility: visible;
  transform: translateX(0);
  box-shadow: var(--vp-shadow-3);
}

.nav {
  padding: var(--vp-space-12) var(--vp-space-16) var(--vp-space-48);
  min-height: 100%;
  border-right: 1px solid var(--vp-c-border);
}

.drawer-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-inline-start: var(--vp-space-8);
  padding-bottom: var(--vp-space-12);
  margin-bottom: var(--vp-space-12);
  border-bottom: 1px solid var(--vp-c-divider);
  font-weight: 600;
}

.drawer-header button {
  display: grid;
  place-items: center;
  width: var(--vp-nav-control-height);
  height: var(--vp-nav-control-height);
  border-radius: var(--vp-nav-control-radius);
  color: var(--vp-c-text-2);
}

.drawer-header button:hover {
  background-color: var(--vp-c-nav-hover-bg);
}

@media (min-width: 960px) {
  .VPSidebar {
    top: calc(var(--vp-nav-height) + var(--vp-layout-top-height, 0px));
    width: var(--vp-sidebar-width);
    visibility: visible;
    transform: none;
    transition: none;
  }

  .nav {
    padding-top: var(--vp-space-24);
  }
}

@media (min-width: 1440px) {
  .VPSidebar {
    left: calc((100vw - var(--vp-layout-max-width)) / 2);
  }
}

.group + .group {
  margin-top: var(--vp-space-16);
  padding-top: var(--vp-space-12);
  border-top: 1px solid var(--vp-c-divider);
}
</style>
