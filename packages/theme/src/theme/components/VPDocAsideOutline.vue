<script setup lang="ts">
import { ref } from 'vue'
import { useLocalNav } from '../composables/local-nav'
import { useData } from '../composables/data'
import { resolveTitle, useActiveAnchor } from '../composables/outline'
import VPDocOutlineItem from './VPDocOutlineItem.vue'

const { page, theme } = useData()
const { headers } = useLocalNav()

const container = ref<HTMLElement>()
const activeLink = useActiveAnchor(container, headers)
</script>

<template>
  <nav
    v-if="headers.length"
    ref="container"
    class="VPDocAsideOutline has-outline"
    :aria-label="resolveTitle(theme)"
  >
    <div class="outline-title" role="heading" aria-level="2">
      {{ resolveTitle(theme) }}
    </div>
    <VPDocOutlineItem
      :key="page.relativePath"
      :headers="headers"
      :root="true"
      :active-link="activeLink"
    />
  </nav>
</template>

<style scoped>
.outline-title {
  padding: var(--vp-space-12) var(--vp-space-8) var(--vp-space-8);
  font-size: var(--vp-font-size-md);
  font-weight: 600;
}
</style>
