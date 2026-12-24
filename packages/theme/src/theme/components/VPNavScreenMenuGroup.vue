<script lang="ts" setup>
import type { CarbonTheme } from '../CarbonTheme.js'
import { useData } from '../composables/data'
import { useActiveNavGroup } from '../composables/nav'
import { ref, useId } from 'vue'
import VPIconChevronDown from './icons/VPIconChevronDown.vue'
import VPNavScreenMenuGroupLink from './VPNavScreenMenuGroupLink.vue'
import VPNavScreenMenuGroupSection from './VPNavScreenMenuGroupSection.vue'

const props = defineProps<{
  text: string
  items: CarbonTheme.NavItemWithChildren['items']
  activeMatch?: string
}>()

const { theme } = useData()
const active = useActiveNavGroup(() => props)
const isOpen = ref(false)

const groupId = useId()

function toggle() {
  isOpen.value = !isOpen.value
}
</script>

<template>
  <div class="VPNavScreenMenuGroup" :class="{ open: isOpen, active }">
    <button
      type="button"
      class="button"
      :aria-controls="groupId"
      :aria-expanded="isOpen"
      @click="toggle"
    >
      <span v-if="text" class="button-text" dir="auto" v-html="text"></span>
      <span v-else class="button-text" dir="auto">{{
        theme.extraMenuLabel || 'More options'
      }}</span>
      <VPIconChevronDown class="button-icon" />
    </button>

    <div v-show="isOpen" :id="groupId" class="items">
      <template v-for="(item, index) in items" :key="index">
        <div v-if="'link' in item" :key="item.text" class="item">
          <VPNavScreenMenuGroupLink :item="item" />
        </div>

        <component
          v-else-if="'component' in item"
          :is="item.component"
          v-bind="item.props"
          screen-menu
        />
        <div v-else class="group">
          <VPNavScreenMenuGroupSection :text="item.text" :items="item.items" />
        </div>
      </template>
    </div>
  </div>
</template>

<style scoped>
.VPNavScreenMenuGroup {
  border-bottom: 1px solid var(--vp-c-divider);
  transition: border-color 0.5s;
}

.VPNavScreenMenuGroup.open {
  padding-bottom: 10px;
}

.VPNavScreenMenuGroup.open .button {
  padding-bottom: 6px;
  color: var(--vp-c-brand-1);
}

.VPNavScreenMenuGroup.open .button-icon {
  /*rtl:ignore*/
  transform: rotate(180deg);
}

.button {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: var(--vp-space-12) var(--vp-space-4);
  gap: var(--vp-space-8);
  overflow-wrap: anywhere;
  text-align: start;
  width: 100%;
  line-height: var(--vp-space-24);
  font-size: var(--vp-font-size-sm);
  font-weight: 500;
  color: var(--vp-c-text-1);
  transition: color 0.25s;
}

.VPNavScreenMenuGroup.active .button,
.button:hover {
  color: var(--vp-c-brand-1);
}

.button-icon {
  flex-shrink: 0;
  width: var(--vp-space-16);
  height: var(--vp-space-16);
  fill: var(--vp-c-text-2);
  transition:
    fill 0.5s,
    transform 0.25s;
}

.group:first-child {
  padding-top: 0px;
}

.group + .group,
.group + .item {
  padding-top: 4px;
}
</style>
