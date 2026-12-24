<script lang="ts" setup>
import { useWindowScroll } from '@vueuse/core'
import { computed, onMounted, ref } from 'vue'
import { useData } from '../composables/data'
import { useLocalNav } from '../composables/local-nav'
import { useSidebar } from '../composables/sidebar'
import VPLocalNavOutlineDropdown from './VPLocalNavOutlineDropdown.vue'
import VPIconAlignLeft from './icons/VPIconAlignLeft.vue'

defineProps<{
  open: boolean
}>()

defineEmits<(e: 'open-menu') => void>()

const { theme, frontmatter } = useData()
const { hasSidebar } = useSidebar()
const { headers } = useLocalNav()
const { y } = useWindowScroll()

const navHeight = ref(0)

onMounted(() => {
  navHeight.value = parseInt(
    getComputedStyle(document.documentElement).getPropertyValue(
      '--vp-nav-height'
    )
  )
})

const empty = computed(() => {
  return headers.value.length === 0
})

const emptyAndNoSidebar = computed(() => {
  return empty.value && !hasSidebar.value
})

const classes = computed(() => {
  return {
    VPLocalNav: true,
    'has-sidebar': hasSidebar.value,
    empty: empty.value,
    fixed: emptyAndNoSidebar.value
  }
})
</script>

<template>
  <div
    v-if="
      frontmatter.layout !== 'home' && (!emptyAndNoSidebar || y >= navHeight)
    "
    :class="classes"
  >
    <div class="container">
      <button
        v-if="hasSidebar"
        class="menu"
        type="button"
        aria-haspopup="dialog"
        :aria-expanded="open"
        aria-controls="VPSidebarNav"
        @click="$emit('open-menu')"
      >
        <VPIconAlignLeft class="menu-icon" />
        <span class="menu-text">
          {{ theme.sidebarMenuLabel || 'Menu' }}
        </span>
      </button>

      <VPLocalNavOutlineDropdown :headers="headers" :navHeight="navHeight" />
    </div>
  </div>
</template>

<style scoped>
.VPLocalNav {
  position: sticky;
  top: 0;
  /*rtl:ignore*/
  left: 0;
  z-index: var(--vp-z-index-local-nav);
  border-bottom: 1px solid var(--vp-c-divider);
  padding-top: var(--vp-layout-top-height, 0px);
  width: 100%;
  background-color: var(--vp-local-nav-bg-color);
}

.VPLocalNav.fixed {
  position: fixed;
}

@media (min-width: 768px) {
  .VPLocalNav {
    top: var(--vp-nav-height);
  }
}

@media (min-width: 960px) {
  .VPLocalNav.has-sidebar {
    padding-left: var(--vp-sidebar-width);
  }

  .VPLocalNav.empty,
  .VPLocalNav .menu {
    display: none;
  }
}

@media (min-width: 1280px) {
  .VPLocalNav {
    display: none;
  }
}

.container {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--vp-space-8);
  padding-inline: var(--vp-space-16);
}

.menu {
  display: flex;
  align-items: center;
  gap: var(--vp-space-8);
  min-height: var(--vp-space-48);
  font-size: var(--vp-font-size-sm);
  font-weight: 500;
  line-height: var(--vp-space-20);
  overflow-wrap: anywhere;
}

.menu:hover {
  color: var(--vp-c-brand-1);
}

.menu-icon {
  flex-shrink: 0;
  width: var(--vp-space-16);
  height: var(--vp-space-16);
  fill: currentColor;
}

@media (min-width: 768px) {
  .container {
    padding-inline: var(--vp-space-32);
  }
}
</style>
