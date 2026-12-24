<script setup lang="ts">
import { inBrowser } from 'vitepress'
import { useFocusTrap } from '@vueuse/integrations/useFocusTrap'
import { computed, provide, ref, watch, watchEffect } from 'vue'
import { useData } from '../composables/data'
import { useNav } from '../composables/nav'
import VPNavBar from './VPNavBar.vue'
import VPNavScreen from './VPNavScreen.vue'

const emit = defineEmits<(e: 'screen-change', open: boolean) => void>()
const { isScreenOpen, closeScreen, toggleScreen } = useNav()
const { frontmatter } = useData()

const hasNavbar = computed(() => {
  return frontmatter.value.navbar !== false
})

provide('close-screen', closeScreen)

// Keep the hamburger available while moving through the full-screen menu.
const header = ref<HTMLElement>()
const { activate, deactivate } = useFocusTrap(header, {
  initialFocus: '.VPNavBarHamburger',
  escapeDeactivates: false
})

watch(
  isScreenOpen,
  (open) => {
    emit('screen-change', open)
    if (open) activate()
    else deactivate()
  },
  { flush: 'post' }
)

watchEffect(() => {
  if (inBrowser) {
    document.documentElement.classList.toggle('hide-nav', !hasNavbar.value)
  }
})
</script>

<template>
  <header
    v-if="hasNavbar"
    class="VPNav"
    ref="header"
    @keydown.esc="closeScreen"
  >
    <VPNavBar :is-screen-open="isScreenOpen" @toggle-screen="toggleScreen">
      <template #nav-bar-title-before>
        <slot name="nav-bar-title-before" />
      </template>
      <template #nav-bar-title-after>
        <slot name="nav-bar-title-after" />
      </template>
      <template #nav-bar-content-menu-after>
        <slot name="nav-bar-content-menu-after" />
      </template>
      <template #nav-bar-content-before>
        <slot name="nav-bar-content-before" />
      </template>
      <template #nav-bar-content-after>
        <slot name="nav-bar-content-after" />
      </template>
    </VPNavBar>
    <VPNavScreen :open="isScreenOpen">
      <template #nav-screen-content-before>
        <slot name="nav-screen-content-before" />
      </template>
      <template #nav-screen-content-after>
        <slot name="nav-screen-content-after" />
      </template>
    </VPNavScreen>
  </header>
</template>

<style scoped>
.VPNav {
  position: relative;
  top: var(--vp-layout-top-height, 0px);
  /*rtl:ignore*/
  left: 0;
  z-index: var(--vp-z-index-nav);
  width: 100%;
  pointer-events: none;
  background-color: var(--vp-nav-bg-color);
  transition: background-color 0.5s;
}

@media (min-width: 768px) {
  .VPNav {
    position: fixed;
  }
}
</style>
