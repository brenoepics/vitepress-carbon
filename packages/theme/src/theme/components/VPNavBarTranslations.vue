<script lang="ts" setup>
import VPIconLanguages from './icons/VPIconLanguages.vue'
import VPFlyout from './VPFlyout.vue'
import VPMenuLink from './VPMenuLink.vue'
import { useData } from '../composables/data'
import { localeAttributes, useLanguages } from '../composables/langs'

const { theme } = useData()
const { localeLinks, currentLang } = useLanguages({ correspondingLink: true })
</script>

<template>
  <VPFlyout
    v-if="localeLinks.length && currentLang.label"
    class="VPNavBarTranslations"
    :icon="VPIconLanguages"
    :label="theme.langMenuLabel || 'Change language'"
  >
    <div class="items">
      <p class="title">
        <bdi>{{ currentLang.label }}</bdi>
      </p>

      <template v-for="locale in localeLinks" :key="locale.link">
        <VPMenuLink :item="locale" v-bind="localeAttributes(locale)" />
      </template>
    </div>
  </VPFlyout>
</template>

<style scoped>
.VPNavBarTranslations {
  display: none;
}

@media (min-width: 768px) {
  .VPNavBarTranslations {
    display: flex;
    align-items: center;
  }
}

.title {
  padding-inline: var(--vp-space-12) var(--vp-space-24);
  line-height: var(--vp-space-32);
  font-size: var(--vp-font-size-sm);
  font-weight: 700;
  color: var(--vp-c-text-1);
}
</style>
