<script setup lang="ts">
import type { CarbonTheme } from '../CarbonTheme.js'
import { ref, watch, onMounted } from 'vue'
import { useAside } from '../composables/aside'
import { useData } from '../composables/data'

const { page } = useData()
const props = defineProps<{
  carbonAds: CarbonTheme.CarbonAdsOptions
}>()

const carbonOptions = props.carbonAds

const { isAsideEnabled } = useAside()
const container = ref<HTMLElement>()

let isInitialized = false

function init() {
  if (!isInitialized && container.value) {
    isInitialized = true
    const s = document.createElement('script')
    s.id = '_carbonads_js'
    const query = new URLSearchParams({
      serve: carbonOptions.code,
      placement: carbonOptions.placement,
      format: carbonOptions.format ?? 'classic'
    })
    s.src = `https://cdn.carbonads.com/carbon.js?${query}`
    s.async = true
    container.value.appendChild(s)
  }
}

watch(
  () => page.value.relativePath,
  () => {
    if (isInitialized && isAsideEnabled.value) {
      const ads = (window as Window & { _carbonads?: { refresh(): void } })
        ._carbonads
      ads?.refresh()
    }
  }
)

// no need to account for option changes during dev, we can just
// refresh the page
if (carbonOptions) {
  onMounted(() => {
    // if the page is loaded when aside is active, load carbon directly.
    // otherwise, only load it if the page resizes to wide enough. this avoids
    // loading carbon at all on mobile where it's never shown
    if (isAsideEnabled.value) {
      init()
    } else {
      watch(isAsideEnabled, (wide) => wide && init())
    }
  })
}
</script>

<template>
  <div class="VPCarbonAdsContainer">
    <div class="outline-title">Carbon Ads</div>
    <div class="VPCarbonAds" ref="container" />
  </div>
</template>

<style scoped>
.outline-title {
  line-height: 32px;
  font-size: 16px;
  font-weight: 600;
  color: var(--vp-c-text-1);
}

.VPCarbonAds {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 16px;
  margin-top: 8px;
  border-radius: 12px;
  min-height: 256px;
  text-align: center;
  line-height: 18px;
  font-weight: 500;
  background-color: var(--vp-carbon-ads-bg-color);
  border: 1px solid var(--vp-c-border);
  font-size: 13px;
}

.VPCarbonAds :deep(img) {
  margin: 0 auto;
  border-radius: 6px;
}

.VPCarbonAds :deep(.carbon-text) {
  display: block;
  margin: 0 auto;
  padding-top: 12px;
  color: var(--vp-carbon-ads-text-color);
  transition: color 0.25s;
}

.VPCarbonAds :deep(.carbon-text:hover) {
  color: var(--vp-carbon-ads-hover-text-color);
}

.VPCarbonAds :deep(.carbon-poweredby) {
  display: block;
  padding-top: 6px;
  font-size: 11px;
  font-weight: 500;
  color: var(--vp-carbon-ads-poweredby-color);
  text-transform: uppercase;
  transition: color 0.25s;
}

.VPCarbonAds :deep(.carbon-poweredby:hover) {
  color: var(--vp-carbon-ads-hover-poweredby-color);
}

.VPCarbonAds :deep(> div) {
  display: none;
}

.VPCarbonAds :deep(> div:first-of-type) {
  display: block;
}
</style>
