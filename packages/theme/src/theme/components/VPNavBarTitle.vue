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

// Use the rendered text of trusted siteTitle markup for the tooltip. This
// preserves entities and nested formatting without parsing HTML a second time.
function vFullTitle(link: HTMLAnchorElement) {
  const text = link.querySelector('.nav-bar-title-text')?.textContent?.trim()
  if (text) link.title = text
  else link.removeAttribute('title')
}

const logoLabel = computed(() => {
  const logo = theme.value.logo
  if (
    (theme.value.siteTitle ?? site.value.title) ||
    (typeof logo === 'object' && logo.alt)
  )
    return undefined
  return site.value.title
})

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
      v-full-title
      :aria-label="logoLabel"
    >
      <slot name="nav-bar-title-before" />
      <VPImage v-if="theme.logo" class="logo" :image="theme.logo" />
      <span
        v-if="theme.siteTitle"
        class="nav-bar-title-text"
        dir="auto"
        v-html="theme.siteTitle"
      />
      <span
        v-else-if="theme.siteTitle === undefined"
        class="nav-bar-title-text"
        dir="auto"
        >{{ site.title }}</span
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
