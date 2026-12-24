<script setup lang="ts">
import { computed } from 'vue'
import type { CarbonTheme } from '../CarbonTheme.js'
import VPImage from './VPImage.vue'
import VPIconCode from './icons/VPIconCode.vue'

export type HighlightIcon = CarbonTheme.FeatureIcon

const props = withDefaults(
  defineProps<{
    glowingActive?: boolean
    glowingIcon?: string
    stringHighlightColors?: string[]
    icon?: HighlightIcon
  }>(),
  {
    glowingIcon: 'var(--vp-c-brand-3)',
    stringHighlightColors: () => [
      'transparent',
      'var(--vp-c-brand-1)',
      'var(--vp-c-brand-3)'
    ]
  }
)

const image = computed(() => {
  if (!props.icon || typeof props.icon === 'string') return null
  const { wrap, width = 24, height = 24, ...source } = props.icon
  return { wrap, attrs: { image: source, width, height } }
})

// Paint the same gradient on both sides, mirrored around the icon.
const line = computed(() => {
  const stops = props.stringHighlightColors
  return stops.length > 1
    ? `linear-gradient(${stops.join(', ')})`
    : (stops[0] ?? 'none')
})
</script>

<template>
  <div class="side-highlight" :style="{ '--vp-highlight-line': line }">
    <div class="string-highlight" />
    <div class="icon" :class="{ 'glowing-active': glowingActive }">
      <VPIconCode v-if="!icon" class="code-icon" />
      <span v-else-if="typeof icon === 'string'" class="markup" v-html="icon" />
      <div v-else-if="image?.wrap" class="icon">
        <VPImage v-bind="image.attrs" />
      </div>
      <VPImage v-else-if="image" v-bind="image.attrs" />
      <span
        aria-hidden="true"
        class="glowing-icon-glow"
        :style="{ background: glowingIcon }"
      />
    </div>
    <div class="string-highlight" />
  </div>
</template>

<style scoped>
.side-highlight {
  display: flex;
  flex: none;
  width: var(--vp-space-24);
  flex-direction: column;
  gap: var(--vp-space-8);
  align-items: center;
}

.string-highlight {
  flex: 1;
  min-height: var(--vp-space-32);
  width: var(--vp-space-2);
  border-radius: var(--vp-radius-pill);
  background: var(--vp-highlight-line);
}

.string-highlight:last-child {
  transform: scaleY(-1);
}

.icon {
  display: grid;
  place-items: center;
  width: 100%;
  position: relative;
  isolation: isolate;
}

.markup,
.code-icon,
.markup :deep(svg) {
  display: block;
  width: 100%;
  fill: currentColor;
}

.glowing-icon-glow {
  position: absolute;
  z-index: -1;
  pointer-events: none;
  inset: calc(-1 * var(--vp-space-20));
  mask-image: radial-gradient(
    ellipse closest-side,
    var(--vp-c-black),
    color-mix(in srgb, var(--vp-c-black) 35%, transparent) 50%,
    transparent
  );
  opacity: 0.45;
}

@media (prefers-reduced-motion: no-preference) {
  .glowing-icon-glow {
    animation-duration: 2.4s;
    animation-timing-function: ease-in-out;
    animation-iteration-count: 2;
  }

  .glowing-active .glowing-icon-glow {
    animation-iteration-count: infinite;
  }

  .glowing-active .glowing-icon-glow,
  .VPHero:focus-within .glowing-icon-glow {
    animation-name: glow;
  }

  @media (hover: hover) {
    .side-highlight:hover .glowing-icon-glow,
    .VPHero:hover .glowing-icon-glow {
      animation-name: glow;
    }
  }
}

@keyframes glow {
  50% {
    opacity: 0.85;
    transform: scale(1.15);
  }
}

@media (forced-colors: active) {
  .glowing-icon-glow {
    display: none;
  }
}
</style>
