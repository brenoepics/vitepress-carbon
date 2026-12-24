<script setup lang="ts">
import { computed, inject, useSlots, type Ref } from 'vue'
import type { CarbonTheme } from '../CarbonTheme.js'
import VPButton from './VPButton.vue'
import VPImage from './VPImage.vue'
import VPHighlight, { type HighlightIcon } from './VPHighlight.vue'

export interface HeroAction {
  theme?: 'brand' | 'alt'
  text: string
  link: string
  target?: string
  rel?: string
}

const props = defineProps<{
  name?: string
  text?: string
  tagline?: string
  image?: CarbonTheme.ThemeableImage
  actions?: HeroAction[]
  icon?: HighlightIcon
}>()

const heroImageSlotExists = inject<Ref<boolean> | undefined>(
  'hero-image-slot-exists',
  undefined
)
const slots = useSlots()
const hasImage = computed(
  () =>
    !!(props.image || (heroImageSlotExists?.value ?? slots['home-hero-image']))
)
</script>

<template>
  <div class="VPHero" :class="{ 'has-image': hasImage, 'has-highlight': icon }">
    <div class="container">
      <div class="main">
        <VPHighlight v-if="icon" class="git-highlight" :icon="icon" />
        <div class="home-hero">
          <slot name="home-hero-info-before" />
          <slot name="home-hero-info">
            <h1 v-if="name || text" class="heading">
              <span v-if="name" class="name" dir="auto">
                <span v-html="name" class="clip"></span>
              </span>
              <span v-if="text" v-html="text" class="text" dir="auto"></span>
            </h1>
            <p v-if="tagline" v-html="tagline" class="tagline" dir="auto"></p>
          </slot>
          <slot name="home-hero-info-after" />
          <div v-if="actions" class="actions">
            <slot name="home-hero-actions-before-actions" />
            <div v-for="action in actions" :key="action.link" class="action">
              <VPButton
                tag="a"
                size="medium"
                :theme="action.theme"
                :text="action.text"
                :href="action.link"
                :target="action.target"
                :rel="action.rel"
              />
            </div>
          </div>
          <slot name="home-hero-actions-after" />
        </div>
      </div>

      <div v-if="hasImage" class="image">
        <div class="image-container">
          <div class="image-bg" />
          <slot name="home-hero-image">
            <VPImage v-if="image" class="image-src" :image="image" />
          </slot>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.VPHero {
  padding: var(--vp-space-32) var(--vp-space-24);
  background: var(--vp-home-hero-overlay), var(--vp-c-bg);
  border-bottom: 1px solid var(--vp-c-border);
  margin-bottom: var(--vp-space-32);
}

.container {
  display: flex;
  align-items: center;
  gap: var(--vp-space-32);
  max-width: var(--vp-home-max-width);
  margin: 0 auto;
}

.main {
  display: flex;
  align-items: stretch;
  flex: 1;
  gap: var(--vp-space-16);
  min-width: 0;
}

.home-hero {
  min-width: 0;
  overflow-wrap: anywhere;
}

.name,
.text {
  display: block;
  font-family: var(--vp-font-family-display);
  font-size: var(--vp-font-size-xl);
  font-weight: 600;
  line-height: 1.16;
  letter-spacing: -0.03em;
  text-wrap: balance;
}

.name {
  color: var(--vp-home-hero-name-color);
}

/* Keep the accent local to heroes that opt into the side highlight. */
.has-highlight .name {
  text-shadow: 0 0 var(--vp-space-24) var(--vp-home-hero-glow);
}

.clip {
  background: var(--vp-home-hero-name-background);
  background-clip: text;
}

.tagline {
  max-width: 52ch;
  margin-top: var(--vp-space-12);
  color: var(--vp-home-hero-muted-color);
  font-size: var(--vp-font-size-md);
  line-height: 1.5;
  text-wrap: pretty;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--vp-space-12);
  margin-top: var(--vp-space-24);
}

.image {
  flex: 0 1 36%;
  min-width: 0;
}

.image-container {
  position: relative;
  display: grid;
  place-items: center;
}

.has-highlight .image-container {
  isolation: isolate;
}

.has-highlight .image-container::before {
  content: '';
  position: absolute;
  z-index: -1;
  pointer-events: none;
  inset: calc(-1 * var(--vp-space-32)) calc(-1 * var(--vp-space-24));
  background: radial-gradient(
    ellipse closest-side,
    var(--vp-home-hero-glow),
    transparent
  );
}

.image-bg {
  position: absolute;
  inset: 0;
  background-image: var(--vp-home-hero-image-background-image);
  filter: var(--vp-home-hero-image-filter);
}

:deep(.image-src) {
  position: relative;
  max-height: calc(var(--vp-space-112) * 2);
  object-fit: contain;
}

@media (max-width: 767px) {
  .container {
    flex-direction: column;
    align-items: stretch;
  }
  :deep(.image-src) {
    max-height: var(--vp-space-128);
  }
  .git-highlight {
    display: none;
  }
}

@media (min-width: 640px) {
  .VPHero {
    padding-inline: var(--vp-space-32);
  }
  .name,
  .text {
    font-size: var(--vp-font-size-2xl);
  }
}

@media (min-width: 1024px) {
  .VPHero {
    padding: var(--vp-space-40) var(--vp-space-64);
  }
  .name,
  .text {
    font-size: var(--vp-home-title-size);
  }
  .tagline {
    font-size: var(--vp-font-size-lg);
  }
}
</style>
