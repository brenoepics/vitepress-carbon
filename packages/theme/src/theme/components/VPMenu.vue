<script lang="ts" setup>
import VPMenuLink from './VPMenuLink.vue'
import VPMenuGroup from './VPMenuGroup.vue'
import type { CarbonTheme } from '../CarbonTheme.js'

defineProps<{
  items?: CarbonTheme.NavItemWithChildren['items']
}>()
</script>

<template>
  <div class="VPMenu">
    <div v-if="items" class="items">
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

    <slot />
  </div>
</template>

<style scoped>
.VPMenu {
  border-radius: var(--vp-radius-large);
  padding: var(--vp-space-8);
  border: 1px solid var(--vp-c-border);
  background-color: var(--vp-c-bg-elv);
  box-shadow: var(--vp-shadow-3);
  max-height: calc(
    100dvh - var(--vp-nav-height) - var(--vp-layout-top-height, 0px)
  );
  max-width: min(20rem, 100vw - var(--vp-space-32));
  min-width: 14rem;
  overflow: hidden auto;
  overscroll-behavior: contain;
}

.VPMenu :deep(.group) {
  margin: 0 -12px;
  padding: 0 12px 12px;
}

.VPMenu :deep(.group + .group) {
  border-top: 1px solid var(--vp-c-border);
  padding: 11px 12px 12px;
}

.VPMenu :deep(.group:last-child) {
  padding-bottom: 0;
}

.VPMenu :deep(.group + .item) {
  border-top: 1px solid var(--vp-c-border);
  padding: 11px 16px 0;
}

.VPMenu :deep(.item) {
  padding: 0 16px;
  white-space: nowrap;
}

.VPMenu :deep(.label) {
  flex-grow: 1;
  line-height: 28px;
  font-size: 12px;
  font-weight: 400;
  color: var(--vp-c-text-2);
}

.VPMenu :deep(.action) {
  padding-inline-start: var(--vp-space-24);
}
</style>
