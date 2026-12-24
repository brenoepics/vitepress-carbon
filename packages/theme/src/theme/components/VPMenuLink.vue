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
  <div class="VPMenuLink">
    <VPLink
      :class="{
        active: isActive(
          page.relativePath,
          item.activeMatch || item.link,
          !!item.activeMatch
        )
      }"
      :href="item.link"
      :target="item.target"
      :rel="item.rel"
    >
      {{ item.text }}
    </VPLink>
  </div>
</template>

<style scoped>
.VPMenuGroup + .VPMenuLink {
  margin-top: var(--vp-space-8);
  border-top: 1px solid var(--vp-c-divider);
  padding-top: var(--vp-space-8);
}

.link {
  display: block;
  border-radius: var(--vp-nav-control-radius);
  padding: var(--vp-space-6) var(--vp-space-8);
  line-height: var(--vp-space-20);
  font-size: var(--vp-font-size-sm);
  font-weight: 400;
  color: var(--vp-c-text-1);
  overflow-wrap: anywhere;
  transition: background-color 0.15s;
}

.link.active {
  background-color: var(--vp-c-default-soft);
  font-weight: 600;
}

.link:hover {
  background-color: var(--vp-c-nav-hover-bg);
}

.link:active {
  background-color: var(--vp-c-nav-active-bg);
}
</style>
