<script lang="ts" setup>
import { useData } from '../composables/data'
import VPNavScreenMenuLink from './VPNavScreenMenuLink.vue'
import VPNavScreenMenuGroup from './VPNavScreenMenuGroup.vue'

const { theme } = useData()
</script>

<template>
  <nav
    v-if="theme.nav"
    class="VPNavScreenMenu"
    :aria-label="theme.navMenuLabel || 'Main Navigation'"
  >
    <template v-for="(item, index) in theme.nav" :key="index">
      <VPNavScreenMenuLink v-if="'link' in item" :item="item" />
      <component
        v-else-if="'component' in item"
        :is="item.component"
        v-bind="item.props"
        screen-menu
      />
      <VPNavScreenMenuGroup
        v-else
        :text="item.text || ''"
        :items="item.items"
        :active-match="item.activeMatch"
      />
    </template>
  </nav>
</template>
