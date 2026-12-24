<script lang="ts" setup>
import { useWindowScroll } from '@vueuse/core'
import { ref, watchPostEffect } from 'vue'
import { useData } from '../composables/data'
import { useLocalNav } from '../composables/local-nav'
import { useSidebar } from '../composables/sidebar'
import VPNavBarAppearance from './VPNavBarAppearance.vue'
import VPNavBarExtra from './VPNavBarExtra.vue'
import VPNavBarHamburger from './VPNavBarHamburger.vue'
import VPNavBarMenu from './VPNavBarMenu.vue'
import VPNavBarSearch from './VPNavBarSearch.vue'
import VPNavBarSocialLinks from './VPNavBarSocialLinks.vue'
import VPNavBarTitle from './VPNavBarTitle.vue'
import VPNavBarTranslations from './VPNavBarTranslations.vue'

defineProps<{
  isScreenOpen: boolean
}>()

defineEmits<(e: 'toggle-screen') => void>()

const { y } = useWindowScroll()
const { hasSidebar } = useSidebar()
const { hasLocalNav } = useLocalNav()
const { frontmatter } = useData()

const classes = ref<Record<string, boolean>>({})

watchPostEffect(() => {
  classes.value = {
    'has-sidebar': hasSidebar.value,
    'has-local-nav': hasLocalNav.value,
    top: frontmatter.value.layout === 'home' && y.value === 0
  }
})
</script>

<template>
  <div class="VPNavBar" :class="classes">
    <div class="container">
      <div class="title">
        <VPNavBarTitle>
          <template #nav-bar-title-before
            ><slot name="nav-bar-title-before"
          /></template>
          <template #nav-bar-title-after
            ><slot name="nav-bar-title-after"
          /></template>
        </VPNavBarTitle>
      </div>

      <div class="content-body">
        <slot name="nav-bar-content-before" />
        <VPNavBarMenu class="menu" />
        <VPNavBarSearch class="search" />
        <slot name="nav-bar-content-menu-after" />
        <VPNavBarTranslations class="translations" />
        <VPNavBarAppearance class="appearance" />
        <VPNavBarSocialLinks class="social-links" />
        <VPNavBarExtra class="extra" />
        <slot name="nav-bar-content-after" />
        <VPNavBarHamburger
          class="hamburger"
          :active="isScreenOpen"
          @click="$emit('toggle-screen')"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
.VPNavBar {
  height: var(--vp-nav-height);
  color: var(--vp-c-nav-title);
  background-color: var(--vp-nav-bg-color);
  border-bottom: 1px solid var(--vp-c-border);
  pointer-events: auto;
}

.container {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--vp-space-12);
  margin: 0 auto;
  max-width: var(--vp-layout-max-width);
  padding-inline: var(--vp-space-16);
  height: 100%;
}

.title {
  min-width: 0;
}

.content-body {
  display: flex;
  align-items: center;
  gap: var(--vp-space-8);
}

@media (min-width: 768px) {
  .container {
    gap: var(--vp-space-24);
    padding-inline: var(--vp-space-24);
  }

  .title {
    max-width: 32%;
  }

  .content-body {
    flex: 1;
    min-width: 0;
  }

  .search {
    margin-inline-start: auto;
  }

  .appearance {
    padding-inline: var(--vp-space-8);
  }

  .social-links {
    gap: var(--vp-space-4);
    padding-inline-start: var(--vp-space-12);
    border-inline-start: 1px solid var(--vp-c-border);
  }
}
</style>
