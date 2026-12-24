<script lang="ts" setup>
import { useData } from '../composables/data'
import { useRoute } from 'vitepress'
import { ref, watch } from 'vue'

const route = useRoute()
const { theme } = useData()
const backToTop = ref<HTMLElement>()

watch(
  () => route.path,
  () => backToTop.value?.focus({ preventScroll: true })
)

function focusOnTargetAnchor({ target }: Event) {
  const el = document.getElementById(
    decodeURIComponent((target as HTMLAnchorElement).hash).slice(1)
  )

  if (el) {
    const removeTabIndex = () => {
      el.removeAttribute('tabindex')
      el.removeEventListener('blur', removeTabIndex)
    }

    el.setAttribute('tabindex', '-1')
    el.addEventListener('blur', removeTabIndex)
    el.focus()
    window.scrollTo(0, 0)
  }
}

defineProps<{ inert?: boolean }>()
</script>

<template>
  <span ref="backToTop" tabindex="-1" />
  <a
    href="#VPContent"
    class="VPSkipLink visually-hidden"
    :inert="inert"
    @click="focusOnTargetAnchor"
  >
    {{ theme.skipToContentLabel ?? 'Skip to content' }}
  </a>
</template>

<style scoped>
.VPSkipLink {
  top: 8px;
  left: 8px;
  padding: 8px 16px;
  z-index: 999;
  border-radius: 8px;
  font-size: 12px;
  font-weight: bold;
  text-decoration: none;
  color: var(--vp-c-brand-1);
  box-shadow: var(--vp-shadow-3);
  background-color: var(--vp-c-bg);
}

.VPSkipLink:focus {
  height: auto;
  width: auto;
  clip: auto;
  clip-path: none;
}

@media (min-width: 1280px) {
  .VPSkipLink {
    top: 14px;
    left: 16px;
  }
}
</style>
