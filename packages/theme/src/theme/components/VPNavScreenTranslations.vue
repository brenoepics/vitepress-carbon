<script setup lang="ts">
import { ref, useId } from 'vue'
import VPIconChevronDown from './icons/VPIconChevronDown.vue'
import VPIconLanguages from './icons/VPIconLanguages.vue'
import { localeAttributes, useLanguages } from '../composables/langs'
import VPLink from './VPLink.vue'

const { localeLinks, currentLang } = useLanguages({ correspondingLink: true })
const isOpen = ref(false)
const id = useId()

function toggle() {
  isOpen.value = !isOpen.value
}
</script>

<template>
  <div
    v-if="localeLinks.length && currentLang.label"
    class="VPNavScreenTranslations"
    :class="{ open: isOpen }"
  >
    <button
      type="button"
      :aria-controls="id"
      :aria-expanded="isOpen"
      class="title"
      @click="toggle"
    >
      <VPIconLanguages class="icon lang" aria-hidden="true" />
      {{ currentLang.label }}
      <VPIconChevronDown class="icon chevron" aria-hidden="true" />
    </button>

    <ul v-show="isOpen" :id="id" class="list">
      <li v-for="locale in localeLinks" :key="locale.link" class="item">
        <VPLink
          class="link"
          v-bind="localeAttributes(locale)"
          :href="locale.link"
          >{{ locale.text }}</VPLink
        >
      </li>
    </ul>
  </div>
</template>

<style scoped>
.title {
  display: flex;
  align-items: center;
  min-height: var(--vp-space-24);
  font-size: var(--vp-font-size-sm);
  line-height: 1.5;
  font-weight: 500;
  color: var(--vp-c-text-1);
}

.icon {
  flex-shrink: 0;
  width: 16px;
  height: 16px;
  fill: currentColor;
}

.icon.lang {
  margin-inline-end: var(--vp-space-8);
}

.icon.chevron {
  margin-inline-start: var(--vp-space-4);
}

.list {
  padding-block-start: var(--vp-space-4);
  padding-inline-start: var(--vp-space-24);
}

.link {
  display: block;
  line-height: var(--vp-space-32);
  font-size: 0.8125rem;
  color: var(--vp-c-text-1);
}
</style>
