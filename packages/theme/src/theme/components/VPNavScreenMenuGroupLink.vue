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
    class="VPNavScreenMenuGroupLink"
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
.VPNavScreenMenuGroupLink {
  display: block;
  margin-inline-start: var(--vp-space-12);
  line-height: var(--vp-space-32);
  font-size: var(--vp-font-size-sm);
  font-weight: 400;
  color: var(--vp-c-text-1);
  transition: color 0.25s;
}

.VPNavScreenMenuGroupLink.active,
.VPNavScreenMenuGroupLink:hover {
  color: var(--vp-c-brand-1);
}
</style>
