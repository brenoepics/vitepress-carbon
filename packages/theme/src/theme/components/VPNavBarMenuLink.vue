<script lang="ts" setup>
import type { CarbonTheme } from '../CarbonTheme.js'
import { useNavItemLink } from '../composables/nav'
import VPLink from './VPLink.vue'

const props = defineProps<{
  item: CarbonTheme.NavItemWithLink
}>()

const { href, active, current } = useNavItemLink(() => props.item)
</script>

<template>
  <VPLink
    class="VPNavBarMenuLink"
    :class="{ active }"
    :aria-current="current ? 'page' : undefined"
    :href="href"
    :no-icon="item.noIcon"
    :target="item.target"
    :rel="item.rel"
  >
    <span dir="auto" v-html="item.text"></span>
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
