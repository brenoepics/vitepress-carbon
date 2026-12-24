<script setup lang="ts">
import { useNavigatorLanguage } from '@vueuse/core'
import { computed, onMounted, ref } from 'vue'
import { useData } from '../composables/data'

const { theme, page, frontmatter, lang } = useData()
const { language } = useNavigatorLanguage()
const mounted = ref(false)
const date = computed(() => {
  const override = frontmatter.value.lastUpdated
  if (override === false) return undefined
  // Keep Carbon's explicit date override, falling back to VitePress' page
  // timestamp when a page uses a flag or an unparseable date.
  if (
    typeof override === 'string' ||
    typeof override === 'number' ||
    override instanceof Date
  ) {
    const explicit = new Date(override)
    if (!Number.isNaN(explicit.getTime())) return explicit
  }
  if (page.value.lastUpdated) {
    const timestamp = new Date(page.value.lastUpdated)
    if (!Number.isNaN(timestamp.getTime())) return timestamp
  }
  return undefined
})

const locale = computed(() =>
  theme.value.lastUpdated?.formatOptions?.forceLocale
    ? lang.value
    : language.value
)

// Format only on the client since server and browser timezones can differ.
onMounted(() => {
  mounted.value = true
})
const datetime = computed(() => {
  if (!mounted.value || !date.value) return ''
  return new Intl.DateTimeFormat(
    locale.value,
    theme.value.lastUpdated?.formatOptions ?? {
      dateStyle: 'short',
      timeStyle: 'short'
    }
  ).format(date.value)
})
</script>

<template>
  <p v-if="date" class="VPLastUpdated">
    <bdi
      >{{
        theme.lastUpdated?.text || theme.lastUpdatedText || 'Last updated'
      }}:</bdi
    >
    <time
      dir="auto"
      :datetime="date.toISOString()"
      :lang="mounted && locale !== lang ? locale : undefined"
      >{{ datetime }}</time
    >
  </p>
</template>

<style scoped>
.VPLastUpdated {
  color: var(--vp-c-text-2);
}
</style>
