<script lang="ts" setup>
import { useData } from '../composables/data'
import VPNavBarMenuLink from './VPNavBarMenuLink.vue'
import VPNavBarMenuGroup from './VPNavBarMenuGroup.vue'

const { theme } = useData()
</script>

<template>
  <nav
    v-if="theme.nav"
    aria-labelledby="main-nav-aria-label"
    class="VPNavBarMenu"
  >
    <span id="main-nav-aria-label" class="visually-hidden">
      Main Navigation
    </span>
    <template v-for="item in theme.nav" :key="JSON.stringify(item)">
      <VPNavBarMenuLink v-if="'link' in item" :item="item" />
      <component
        v-else-if="'component' in item"
        :is="item.component"
        v-bind="item.props"
      />
      <VPNavBarMenuGroup v-else :item="item" />
    </template>
  </nav>
</template>

<style scoped>
.VPNavBarMenu {
  display: none;
}

@media (min-width: 768px) {
  .VPNavBarMenu {
    display: flex;
    align-items: center;
    min-width: 0;
    gap: var(--vp-space-4);
  }
}

.VPNavBarMenu > .active {
  position: relative;
  color: var(--vp-c-nav-title);
  font-weight: 600;
}

.VPNavBarMenu > .active::after {
  content: '';
  position: absolute;
  inset-inline: 0;
  top: calc(50% + var(--vp-nav-height) / 2 - 2px);
  height: 2px;
  background-color: var(--vp-nav-active-indicator);
}
</style>
