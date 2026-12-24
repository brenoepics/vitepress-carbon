<script setup lang="ts">
import { computed } from 'vue'
import { useData } from '../composables/data'
import { useLanguages } from '../composables/langs'
import { useSidebar } from '../composables/sidebar'
import { normalizeLink } from '../support/utils'
import VPImage from './VPImage.vue'

const { site, theme } = useData()
const { hasSidebar } = useSidebar()
const { currentLang } = useLanguages()

const link = computed(() =>
  typeof theme.value.logoLink === 'string'
    ? theme.value.logoLink
    : theme.value.logoLink?.link
)

const rel = computed(() =>
  typeof theme.value.logoLink === 'string'
    ? undefined
    : theme.value.logoLink?.rel
)

const target = computed(() =>
  typeof theme.value.logoLink === 'string'
    ? undefined
    : theme.value.logoLink?.target
)
</script>

<template>
  <div class="VPNavBarTitle" :class="{ 'has-sidebar': hasSidebar }">
    <a
      class="title"
      :href="link ?? normalizeLink(currentLang.link)"
      :rel="rel"
      :target="target"
    >
      <slot name="nav-bar-title-before" />
      <VPImage v-if="theme.logo" class="logo" :image="theme.logo" />
      <template v-if="theme.siteTitle"
        ><span class="nav-bar-title-text">{{ theme.siteTitle }}</span></template
      >
      <template v-else-if="theme.siteTitle === undefined"
        ><span class="nav-bar-title-text">{{ site.title }}</span></template
      >
      <slot name="nav-bar-title-after" />
    </a>
  </div>
</template>

<style scoped>
.title {
  display: flex;
  align-items: center;
  gap: var(--vp-space-12);
  height: var(--vp-nav-control-height);
  color: var(--vp-c-nav-title);
  border-radius: var(--vp-nav-control-radius);
}

.nav-bar-title-text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  line-height: 1.375;
  font-size: var(--vp-font-size-md);
  font-weight: 600;
}

.title:hover .nav-bar-title-text {
  text-decoration: underline;
  text-underline-offset: var(--vp-space-4);
}

:deep(.logo) {
  flex-shrink: 0;
  height: var(--vp-nav-logo-height);
}
</style>
