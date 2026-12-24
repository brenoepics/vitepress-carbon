<script lang="ts" setup>
import type { CarbonTheme } from '../CarbonTheme.js'
import { inject } from 'vue'
import { useNavItemLink } from '../composables/nav'
import VPLink from './VPLink.vue'

const props = defineProps<{
  item: CarbonTheme.NavItemWithLink
}>()

const closeScreen = inject('close-screen') as () => void
const { href, active, current } = useNavItemLink(() => props.item)
</script>

<template>
  <VPLink
    class="VPNavScreenMenuLink"
    :class="{ active }"
    :aria-current="current ? 'page' : undefined"
    :href="href"
    :no-icon="item.noIcon"
    :target="item.target"
    :rel="item.rel"
    @click="closeScreen"
  >
    <span dir="auto" v-html="item.text" />
  </VPLink>
</template>

<style scoped>
.VPNavScreenMenuLink {
  display: block;
  border-bottom: 1px solid var(--vp-c-divider);
  padding: 12px 0 11px;
  line-height: var(--vp-space-24);
  font-size: var(--vp-font-size-sm);
  font-weight: 500;
  color: var(--vp-c-text-1);
  transition:
    border-color 0.25s,
    color 0.25s;
}

.VPNavScreenMenuLink.active,
.VPNavScreenMenuLink:hover {
  color: var(--vp-c-brand-1);
}
</style>
