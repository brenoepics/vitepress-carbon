<script lang="ts" setup>
/* oxlint-disable @typescript-eslint/no-explicit-any */
import { ref, useId } from 'vue'
import VPIconChevronDown from './icons/VPIconChevronDown.vue'
import VPNavScreenMenuGroupLink from './VPNavScreenMenuGroupLink.vue'
import VPNavScreenMenuGroupSection from './VPNavScreenMenuGroupSection.vue'

defineProps<{
  text: string
  items: any[]
}>()

const isOpen = ref(false)

const groupId = useId()

function toggle() {
  isOpen.value = !isOpen.value
}
</script>

<template>
  <div class="VPNavScreenMenuGroup" :class="{ open: isOpen }">
    <button
      type="button"
      class="button"
      :aria-controls="groupId"
      :aria-expanded="isOpen"
      @click="toggle"
    >
      <span class="button-text" v-html="text"></span>
      <VPIconChevronDown class="button-icon" />
    </button>

    <div v-show="isOpen" :id="groupId" class="items">
      <template v-for="item in items" :key="item.text">
        <div v-if="'link' in item" :key="item.text" class="item">
          <VPNavScreenMenuGroupLink :item="item" />
        </div>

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
  line-height: 24px;
  font-size: 14px;
  font-weight: 500;
  color: var(--vp-c-text-1);
  transition: color 0.25s;
}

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
