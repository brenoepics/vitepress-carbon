<script lang="ts" setup>
import type { CarbonTheme } from '../CarbonTheme.js'
import { useNavItemLink } from '../composables/nav'
import VPLink from './VPLink.vue'

defineOptions({ inheritAttrs: false })
const props = defineProps<{
  rel?: string
  item: CarbonTheme.NavItemWithLink
}>()

const { href, active, current } = useNavItemLink(() => props.item)
</script>

<template>
  <div class="VPMenuLink">
    <VPLink
      v-bind="$attrs"
      :class="{ active }"
      :aria-current="current ? 'page' : undefined"
      :href="href"
      :no-icon="item.noIcon"
      :target="item.target"
      :rel="props.rel ?? item.rel"
    >
      <span dir="auto" v-html="item.text" />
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
