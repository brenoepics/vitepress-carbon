<script lang="ts" setup>
/* oxlint-disable @typescript-eslint/no-explicit-any */
import { onClickOutside, onKeyStroke } from '@vueuse/core'
import { nextTick, ref, useId } from 'vue'
import { useFlyout } from '../composables/flyout'
import VPIconChevronDown from './icons/VPIconChevronDown.vue'
import VPIconMoreHorizontal from './icons/VPIconMoreHorizontal.vue'
import VPMenu from './VPMenu.vue'

defineProps<{
  icon?: any
  button?: string
  label?: string
  items?: any[]
}>()

const open = ref(false)
const el = ref<HTMLElement>()

const trigger = ref<HTMLButtonElement>()
const menu = ref<HTMLElement>()
const id = useId()

useFlyout({ el, onBlur: close })
onClickOutside(el, close)
onKeyStroke('Escape', () => {
  if (!open.value) return
  close()
  if (el.value?.contains(document.activeElement)) trigger.value?.focus()
})

function close() {
  open.value = false
}

async function moveFocus(step: number) {
  open.value = true
  await nextTick()
  const links = menu.value?.querySelectorAll<HTMLElement>(
    'a[href], button:not(:disabled)'
  )
  if (!links?.length) return
  const index = Array.from(links).findIndex(
    (link) => link === document.activeElement
  )
  const next =
    index < 0
      ? step > 0
        ? 0
        : links.length - 1
      : (index + step + links.length) % links.length
  links[next]?.focus()
}

function onMenuClick(event: MouseEvent) {
  if ((event.target as Element).closest('a[href]')) close()
}
</script>

<template>
  <div
    class="VPFlyout"
    ref="el"
    @keydown.down.prevent="moveFocus(1)"
    @keydown.up.prevent="moveFocus(-1)"
  >
    <button
      type="button"
      class="button"
      ref="trigger"
      :aria-controls="id"
      :aria-expanded="open"
      :aria-label="label"
      @click="open = !open"
    >
      <span v-if="button || icon" class="text">
        <component
          v-if="icon"
          :is="icon"
          class="option-icon"
          aria-hidden="true"
        />
        <span v-if="button" dir="auto" v-html="button"></span>
        <VPIconChevronDown class="text-icon" aria-hidden="true" />
      </span>

      <VPIconMoreHorizontal v-else class="icon" aria-hidden="true" />
    </button>

    <div v-show="open" :id="id" ref="menu" class="menu" @click="onMenuClick">
      <VPMenu :items="items">
        <slot />
      </VPMenu>
    </div>
  </div>
</template>

<style scoped>
.VPFlyout {
  position: relative;
  min-width: 0;
  height: var(--vp-nav-control-height);
  color: var(--vp-c-nav-title);
  font-size: var(--vp-font-size-sm);
}

.button {
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--vp-nav-control-radius);
  font-weight: inherit;
  min-width: var(--vp-nav-control-height);
  max-width: 100%;
  height: 100%;
  transition: background-color 0.15s;
}

.button:hover,
.button[aria-expanded='true'] {
  background-color: var(--vp-c-nav-hover-bg);
}

.button:active {
  background-color: var(--vp-c-nav-active-bg);
}

.text {
  display: flex;
  align-items: center;
  gap: var(--vp-space-4);
  min-width: 0;
  padding-inline: var(--vp-space-12) var(--vp-space-8);
  font-size: var(--vp-font-size-sm);
  font-weight: inherit;
}

.text span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.option-icon,
.text-icon,
.icon {
  width: var(--vp-space-16);
  height: var(--vp-space-16);
  flex-shrink: 0;
  fill: currentColor;
}

.text-icon {
  color: var(--vp-c-nav-text);
  transition: transform 0.15s;
}

.button[aria-expanded='true'] .text-icon {
  transform: rotate(180deg);
}

.menu {
  position: absolute;
  top: calc(100% + var(--vp-space-8));
  inset-inline-end: 0;
  width: max-content;
  z-index: 1;
}

.VPNavBarMenuGroup .menu {
  inset-inline: 0 auto;
}
</style>
