<script setup lang="ts">
import { reactive } from 'vue'
import type { MenuItem } from '../composables/outline'
import VPIconChevronDown from './icons/VPIconChevronDown.vue'

defineProps<{
  headers: MenuItem[]
  root?: boolean
  activeLink?: string
}>()

const collapsed = reactive(new Set<string>())

function toggle(link: string) {
  if (collapsed.has(link)) collapsed.delete(link)
  else collapsed.add(link)
}

function focusHeading(event: MouseEvent, link: string) {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
  document.getElementById(link.slice(1))?.focus({ preventScroll: true })
}
</script>

<template>
  <ul class="VPDocOutlineItem" :class="root ? 'root' : 'nested'">
    <li v-for="{ children, link, title } in headers" :key="link">
      <div class="vp-outline-item">
        <a
          :href="link"
          :title="title"
          class="vp-outline-li"
          :class="{ active: activeLink === link }"
          :aria-current="activeLink === link ? 'location' : undefined"
          @click="focusHeading($event, link)"
        >
          <span class="outline-link" dir="auto">{{ title }}</span>
        </a>
        <button
          v-if="root && children?.length"
          type="button"
          class="toggle"
          :aria-expanded="!collapsed.has(link)"
          :aria-label="title"
          @click="toggle(link)"
        >
          <VPIconChevronDown class="folder-icon" />
        </button>
      </div>
      <VPDocOutlineItem
        v-if="children?.length"
        v-show="!collapsed.has(link)"
        :headers="children"
        :active-link="activeLink"
      />
    </li>
  </ul>
</template>

<style scoped>
.VPDocOutlineItem .nested {
  padding-inline-start: var(--vp-space-16);
}

.vp-outline-item {
  display: flex;
  align-items: center;
  border-radius: var(--vp-radius-default);
}

.vp-outline-li {
  display: block;
  flex: 1;
  min-width: 0;
  padding: var(--vp-space-6) var(--vp-space-8);
  line-height: 1.5;
  font-size: var(--vp-font-size-sm);
  color: var(--vp-c-text-2);
  overflow-wrap: anywhere;
  border-radius: inherit;
}

.toggle {
  flex: 0 0 auto;
  display: grid;
  place-items: center;
  width: var(--vp-nav-control-height);
  height: var(--vp-nav-control-height);
  color: var(--vp-c-text-2);
  border-radius: inherit;
}

.folder-icon {
  width: var(--vp-space-16);
  height: var(--vp-space-16);
  fill: currentColor;
}

.toggle[aria-expanded='false'] .folder-icon {
  transform: rotate(-90deg);
}

.toggle:hover,
.vp-outline-li:hover {
  background-color: var(--color-action-list-item-default-hover-bg);
  color: var(--vp-c-text-1);
}

.vp-outline-li.active,
li:has(> .nested .active)
  > .vp-outline-item:has([aria-expanded='false'])
  .vp-outline-li {
  color: var(--vp-c-brand-1);
  font-weight: 600;
}
</style>
