<script lang="ts" setup>
import { useData } from '../composables/data'
import VPNavBarMenuLink from './VPNavBarMenuLink.vue'
import VPNavBarMenuGroup from './VPNavBarMenuGroup.vue'

withDefaults(defineProps<{ count?: number }>(), { count: Infinity })
const { theme } = useData()
</script>

<template>
  <nav
    v-if="theme.nav?.length"
    :aria-label="theme.navMenuLabel || 'Main Navigation'"
    class="VPNavBarMenu"
  >
    <ul class="nav-items">
      <li
        v-for="(item, index) in theme.nav"
        :key="index"
        class="nav-entry"
        :class="{ collapsed: index >= count }"
      >
        <VPNavBarMenuLink v-if="'link' in item" :item="item" />
        <component
          v-else-if="'component' in item"
          :is="item.component"
          v-bind="item.props"
        />
        <VPNavBarMenuGroup v-else :item="item" />
      </li>
    </ul>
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
  }

  .nav-items {
    display: flex;
    align-items: center;
    gap: var(--vp-space-4);
  }

  .nav-entry {
    width: max-content;
    flex: none;
  }

  .nav-entry.collapsed {
    position: absolute;
    inset-inline-end: 100%;
    visibility: hidden;
    pointer-events: none;
  }
}

.nav-entry > .active {
  position: relative;
  color: var(--vp-c-nav-title);
  font-weight: 600;
}

.nav-entry > .active::after {
  content: '';
  position: absolute;
  inset-inline: 0;
  top: calc(50% + var(--vp-nav-height) / 2 - 2px);
  height: 2px;
  background-color: var(--vp-nav-active-indicator);
}
</style>
