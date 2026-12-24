<script lang="ts" setup>
import type { CarbonTheme } from '../CarbonTheme.js'
import { computed } from 'vue'
import { withBase } from 'vitepress'
import { isExternal } from '../../shared'
import VPIcon from './VPIcon.vue'
import { icons } from '../support/socialIcons'

const props = defineProps<{
  icon: CarbonTheme.SocialLinkIcon
  link: string
  ariaLabel?: string
  target?: string
  me?: boolean
}>()

const qualifiedIcon = computed(() => {
  const { icon } = props
  if (typeof icon === 'object') return icon
  // The bundled SVGs also work on VitePress 1, before its icon service.
  if (Object.hasOwn(icons, icon))
    return { svg: icons[icon as keyof typeof icons] }
  return icon.includes(':') ? icon : `simple-icons:${icon}`
})
</script>

<template>
  <a
    class="VPSocialLink no-icon"
    :href="withBase(link)"
    :aria-label="ariaLabel ?? (typeof icon === 'string' ? icon : link)"
    :target="target ?? (isExternal(link) ? '_blank' : undefined)"
    :rel="me ? 'me noopener' : 'noopener'"
  >
    <VPIcon :icon="qualifiedIcon" aria-hidden="true" />
  </a>
</template>

<style scoped>
.VPSocialLink {
  display: flex;
  justify-content: center;
  align-items: center;
  flex: 0 0 auto;
  width: var(--vp-nav-control-height);
  height: var(--vp-nav-control-height);
  border: 1px solid transparent;
  border-radius: var(--vp-nav-control-radius);
  color: var(--vp-c-nav-text);
  transition:
    background-color 0.15s ease,
    border-color 0.15s ease,
    color 0.15s ease;
}

.VPSocialLink:hover {
  background-color: var(--vp-c-nav-hover-bg);
  border-color: var(--vp-c-nav-hover-border);
  color: var(--vp-c-nav-text-hover);
}

.VPSocialLink:focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 1px;
}

.VPSocialLink > .VPIcon {
  width: 20px;
  height: 20px;
  fill: currentColor;
}

@media (prefers-reduced-motion: reduce) {
  .VPSocialLink {
    transition: none;
  }
}
</style>
