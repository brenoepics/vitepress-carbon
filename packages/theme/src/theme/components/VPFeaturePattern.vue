<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  mouseX: number
  mouseY: number
}>()

const style = computed<{ maskImage: string; WebKitMaskImage: string }>(() => {
  const maskImage = `radial-gradient(180px at ${props.mouseX}px ${props.mouseY}px, white, transparent)`
  return { maskImage, WebKitMaskImage: maskImage }
})
</script>

<template>
  <div class="pointer-events-none">
    <div class="pattern-gradient" :style="style"></div>
    <div class="pattern-gradient-1" :style="style"></div>
  </div>
</template>
<style scoped>
.pointer-events-none {
  pointer-events: none;
  opacity: 0;
}

.pattern-gradient-1,
.pattern-gradient {
  position: absolute;
  inset: 0;
  background-color: var(--mktg-accent-primary);
  transition-property:
    color, background-color, border-color, text-decoration-color, fill, stroke,
    opacity, box-shadow, transform, filter, backdrop-filter;
  filter: blur(100px);
  mix-blend-mode: soft-light;
  will-change: transform;
  transition-timing-function: cubic-bezier(0.16, 1, 0.3, 1);
  transition-duration: 1.2s;
}

.pattern-gradient-1 {
  border-radius: 0.75rem;
  transition-duration: 1.6s;
}
</style>
