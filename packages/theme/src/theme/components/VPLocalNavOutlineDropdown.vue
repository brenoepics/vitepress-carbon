<script setup lang="ts">
import { onClickOutside } from '@vueuse/core'
import { onContentUpdated } from 'vitepress'
import { nextTick, ref } from 'vue'
import { useData } from '../composables/data'
import { resolveTitle, type MenuItem } from '../composables/outline'
import VPDocOutlineItem from './VPDocOutlineItem.vue'
import VPIconChevronRight from './icons/VPIconChevronRight.vue'

const props = defineProps<{
  headers: MenuItem[]
  navHeight: number
}>()

const { theme } = useData()
const open = ref(false)
const vh = ref(0)
const main = ref<HTMLDivElement>()
const trigger = ref<HTMLButtonElement>()
const items = ref<HTMLDivElement>()

onClickOutside(main, () => {
  open.value = false
})

function onEscape() {
  if (open.value) {
    open.value = false
    trigger.value?.focus()
  }
}

function onBlur(event: FocusEvent) {
  if (!main.value?.contains(event.relatedTarget as Node)) open.value = false
}

onContentUpdated(() => {
  open.value = false
})

function toggle() {
  open.value = !open.value
  vh.value = window.innerHeight + Math.min(window.scrollY - props.navHeight, 0)
}

function onItemClick(e: Event) {
  if ((e.target as HTMLElement).closest('a.vp-outline-li')) {
    // disable animation on hash navigation when page jumps
    if (items.value) {
      items.value.style.transition = 'none'
    }
    nextTick(() => {
      open.value = false
    })
  }
}

function scrollToTop() {
  open.value = false
  window.scrollTo({
    top: 0,
    left: 0,
    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 'instant'
      : 'smooth'
  })
}
</script>

<template>
  <div
    class="VPLocalNavOutlineDropdown"
    :style="{ '--vp-vh': vh + 'px' }"
    ref="main"
    @keydown.esc="onEscape"
    @focusout="onBlur"
  >
    <button
      type="button"
      ref="trigger"
      :aria-expanded="open"
      @click="toggle"
      :class="{ open }"
      v-if="headers.length > 0"
    >
      {{ resolveTitle(theme) }}
      <VPIconChevronRight class="icon" />
    </button>
    <button type="button" @click="scrollToTop" v-else>
      {{ theme.returnToTopLabel || 'Return to top' }}
    </button>
    <Transition name="flyout">
      <div v-if="open" ref="items" class="items" @click="onItemClick">
        <div class="header">
          <a class="top-link" href="#" @click.prevent="scrollToTop">
            {{ theme.returnToTopLabel || 'Return to top' }}
          </a>
        </div>
        <div class="outline">
          <VPDocOutlineItem :headers="headers" />
        </div>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.VPLocalNavOutlineDropdown button {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--vp-space-4);
  min-height: var(--vp-space-48);
  font-size: var(--vp-font-size-sm);
  line-height: var(--vp-space-20);
  font-weight: 500;
  color: var(--vp-c-text-2);
  overflow-wrap: anywhere;
}

.VPLocalNavOutlineDropdown button:hover,
.VPLocalNavOutlineDropdown button.open {
  color: var(--vp-c-text-1);
}

.icon {
  flex-shrink: 0;
  width: var(--vp-space-16);
  height: var(--vp-space-16);
  fill: currentColor;
  transform: rotate(90deg);
  transition: transform 0.15s;
}

.open > .icon {
  transform: rotate(270deg);
}

.items {
  position: absolute;
  top: 100%;
  right: var(--vp-space-16);
  left: var(--vp-space-16);
  border: 1px solid var(--vp-c-border);
  border-radius: var(--vp-radius-large);
  background-color: var(--vp-c-bg-elv);
  max-height: calc(
    var(--vp-vh, 100vh) - var(--vp-nav-height) - var(--vp-space-64)
  );
  overflow: hidden auto;
  overscroll-behavior: contain;
  box-shadow: var(--vp-shadow-3);
}

@media (min-width: 960px) {
  .VPLocalNavOutlineDropdown {
    position: relative;
  }

  .items {
    right: auto;
    left: 0;
    width: 20rem;
  }
}

.header {
  border-bottom: 1px solid var(--vp-c-divider);
}

.top-link {
  display: block;
  padding: 0 var(--vp-space-16);
  line-height: var(--vp-space-40);
  font-size: var(--vp-font-size-sm);
  font-weight: 500;
  color: var(--vp-c-brand-1);
}

.outline {
  padding: var(--vp-space-8);
}

.flyout-enter-active {
  transition: all 0.2s ease-out;
}

.flyout-leave-active {
  transition: all 0.15s ease-in;
}

.flyout-enter-from,
.flyout-leave-to {
  opacity: 0;
  transform: translateY(-16px);
}
</style>
