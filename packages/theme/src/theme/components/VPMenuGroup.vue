<script lang="ts" setup>
import VPMenuLink from './VPMenuLink.vue'
import type { CarbonTheme } from '../CarbonTheme.js'

defineProps<{
  text?: string
  items: CarbonTheme.NavItemWithChildren['items']
}>()
</script>

<template>
  <div class="VPMenuGroup">
    <p v-if="text" class="title">{{ text }}</p>

    <template v-for="(item, index) in items" :key="index">
      <VPMenuLink v-if="'link' in item" :item="item" />
      <component
        v-else-if="'component' in item"
        :is="item.component"
        v-bind="item.props"
        menu
      />
      <VPMenuGroup v-else :text="item.text" :items="item.items" />
    </template>
  </div>
</template>

<style scoped>
.VPMenuGroup:not(:first-child) {
  margin-top: var(--vp-space-8);
  border-top: 1px solid var(--vp-c-divider);
  padding-top: var(--vp-space-8);
}

.title {
  padding: var(--vp-space-4) var(--vp-space-8);
  line-height: var(--vp-space-20);
  font-size: var(--vp-font-size-xs);
  font-weight: 600;
  color: var(--vp-c-text-2);
  overflow-wrap: anywhere;
}
</style>
