<script lang="ts" setup>
import { useAppearanceSwitch } from '../composables/nav'
import VPSwitchAppearance from './VPSwitchAppearance.vue'

const hasAppearance = useAppearanceSwitch()
</script>

<template>
  <div v-if="hasAppearance" class="VPNavBarAppearance">
    <VPSwitchAppearance />
  </div>
</template>

<style scoped>
.VPNavBarAppearance {
  display: none;
}

@media (min-width: 768px) {
  .VPNavBarAppearance {
    display: flex;
    align-items: center;
  }
}
</style>
