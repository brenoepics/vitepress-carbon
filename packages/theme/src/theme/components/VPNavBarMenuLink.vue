<script lang="ts" setup>
import type { CarbonTheme } from '../CarbonTheme.js'
import { useData } from '../composables/data'
import { isActive } from '../../shared'
import VPLink from './VPLink.vue'

defineProps<{
  item: CarbonTheme.NavItemWithLink
}>()

const { page } = useData()
</script>

<template>
  <VPLink
    :class="{
      VPNavBarMenuLink: true,
      active: isActive(
        page.relativePath,
        item.activeMatch || item.link,
        !!item.activeMatch
      )
    }"
    :href="item.link"
    :target="item.target"
    :rel="item.rel"
    :aria-current="isActive(page.relativePath, item.link) ? 'page' : undefined"
  >
    <span v-html="item.text"></span>
  </VPLink>
</template>

<style scoped>
.VPNavBarMenuLink {
  display: flex;
  align-items: center;
  min-width: 0;
  height: var(--vp-nav-control-height);
  border-radius: var(--vp-nav-control-radius);
  padding-inline: var(--vp-space-12);
  font-size: var(--vp-font-size-sm);
  color: var(--vp-c-nav-title);
  transition: background-color 0.15s;
}

.VPNavBarMenuLink span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.VPNavBarMenuLink:hover {
  background-color: var(--vp-c-nav-hover-bg);
}

.VPNavBarMenuLink:active {
  background-color: var(--vp-c-nav-active-bg);
}
</style>
