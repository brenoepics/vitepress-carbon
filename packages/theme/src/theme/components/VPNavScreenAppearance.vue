<script lang="ts" setup>
import { useId } from 'vue'
import { useAppearanceSwitch } from '../composables/nav'
import { useData } from '../composables/data'
import VPSwitchAppearance from './VPSwitchAppearance.vue'

const { theme } = useData()
const appearanceId = useId()
const hasAppearance = useAppearanceSwitch()
</script>

<template>
  <div v-if="hasAppearance" class="VPNavScreenAppearance">
    <p :id="appearanceId" class="text">
      {{ theme.darkModeSwitchLabel || 'Appearance' }}
    </p>
    <VPSwitchAppearance :aria-labelledby="appearanceId" />
  </div>
</template>

<style scoped>
.VPNavScreenAppearance {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-radius: 8px;
  padding: 12px 14px 12px 16px;
  background-color: var(--vp-c-bg-soft);
}

.text {
  line-height: var(--vp-space-24);
  font-size: var(--vp-font-size-xs);
  font-weight: 500;
  color: var(--vp-c-text-2);
}
</style>
