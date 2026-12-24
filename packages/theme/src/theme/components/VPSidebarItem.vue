<script setup lang="ts">
/* eslint-disable vue/no-v-text-v-html-on-component */
import { computed, useId } from 'vue'
import type { CarbonTheme } from '../CarbonTheme.js'
import { useSidebarControl } from '../composables/sidebar'
import VPIconChevronRight from './icons/VPIconChevronRight.vue'
import VPLink from './VPLink.vue'

const props = defineProps<{
  item: CarbonTheme.SidebarItem
  depth: number
}>()

const {
  collapsed,
  collapsible,
  isLink,
  isActiveLink,
  hasActiveLink,
  hasChildren,
  toggle
} = useSidebarControl(computed(() => props.item))

const sectionTag = computed(() =>
  hasChildren.value && props.depth < 5 && props.item.text ? 'section' : 'div'
)

const id = useId()

const textTag = computed(() => {
  if (props.depth >= 5) {
    return 'p'
  }

  return !hasChildren.value ? 'p' : `h${props.depth + 2}`
})

const classes = computed(() => [
  [`level-${props.depth}`],
  { collapsible: collapsible.value },
  { collapsed: collapsed.value },
  { 'is-link': isLink.value },
  { 'is-active': isActiveLink.value },
  { 'has-active': hasActiveLink.value }
])
</script>

<template>
  <component :is="sectionTag" class="VPSidebarItem" :class="classes">
    <div v-if="item.text" class="item">
      <VPLink
        v-if="item.link"
        :href="item.link"
        :rel="item.rel"
        :target="item.target"
        :aria-current="isActiveLink ? 'page' : undefined"
      >
        <component
          :is="textTag"
          class="text"
          :id="collapsible ? id : undefined"
          dir="auto"
          v-html="item.text"
        />
      </VPLink>
      <component
        v-else-if="collapsible && hasChildren"
        :is="textTag"
        class="text"
      >
        <button
          type="button"
          class="toggle"
          :aria-expanded="!collapsed"
          @click="toggle"
        >
          <span dir="auto" v-html="item.text" />
          <VPIconChevronRight class="caret-icon" />
        </button>
      </component>
      <component
        v-else
        :is="textTag"
        class="text"
        dir="auto"
        v-html="item.text"
      />

      <button
        v-if="item.link && collapsible && hasChildren"
        type="button"
        class="caret"
        :aria-labelledby="id"
        :aria-expanded="!collapsed"
        @click="toggle"
      >
        <VPIconChevronRight class="caret-icon" />
      </button>
    </div>

    <div v-if="hasChildren && depth < 5" v-show="!collapsed" class="items">
      <VPSidebarItem
        v-for="(i, index) in item.items"
        :key="i.link ?? i.text ?? index"
        :item="i"
        :depth="depth + 1"
      />
    </div>
  </component>
</template>

<style scoped>
.item {
  position: relative;
  display: flex;
  align-items: center;
  color: var(--vp-c-text-1);
  border-radius: var(--vp-radius-default);
}

.text,
.link {
  flex: 1;
  min-width: 0;
  border-radius: inherit;
}

.link,
.toggle,
.item > .text:not(:has(.toggle)) {
  display: flex;
  align-items: center;
  min-height: var(--vp-nav-control-height);
  padding: var(--vp-space-6) var(--vp-space-8);
}

.text,
.toggle {
  text-align: start;
  font-size: var(--vp-font-size-sm);
  line-height: var(--vp-space-20);
  overflow-wrap: anywhere;
}

.toggle,
.caret {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--vp-space-8);
  width: 100%;
  border-radius: inherit;
  font-weight: inherit;
}

.caret {
  width: var(--vp-nav-control-height);
  height: var(--vp-nav-control-height);
  justify-content: center;
}

.caret-icon {
  flex-shrink: 0;
  width: var(--vp-space-16);
  height: var(--vp-space-16);
  fill: var(--vp-c-text-2);
  transform: rotate(90deg);
  transition: transform 0.15s;
}

.collapsed > .item .caret-icon {
  transform: scaleX(var(--vp-direction-multiplier, 1));
}

.level-0 > .item .text,
.level-0 > .item .toggle {
  font-weight: 600;
}

.level-0:not(.is-link) > .item .text,
.level-0:not(.is-link) > .item .toggle {
  font-size: var(--vp-font-size-xs);
  color: var(--vp-c-text-2);
}

.link:hover,
.toggle:hover,
.caret:hover {
  background-color: var(--vp-c-nav-hover-bg);
}

.is-active > .item {
  background-color: var(--vp-c-default-soft);
}

.is-active > .item .text {
  font-weight: 600;
}

.is-active > .item::before {
  content: '';
  position: absolute;
  inset-block: var(--vp-space-4);
  inset-inline-start: calc(-1 * var(--vp-space-8));
  width: var(--vp-space-4);
  border-radius: var(--vp-radius-small);
  background-color: var(--vp-c-brand-1);
}

.VPSidebarItem:not(.level-0) > .items {
  margin-inline-start: var(--vp-space-16);
  border-inline-start: 1px solid var(--vp-c-divider);
  padding-inline-start: var(--vp-space-8);
}

@media (max-width: 959px) {
  .link,
  .toggle,
  .caret {
    min-height: var(--vp-space-40);
  }
}
</style>
