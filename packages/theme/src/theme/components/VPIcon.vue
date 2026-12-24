<script setup lang="ts">
import * as vitepress from 'vitepress'
import { useTemplateRef, type ComputedRef, type ShallowRef } from 'vue'

type Icon = string | { svg: string }
type UseIcon = (
  icon: () => Icon,
  element: Readonly<ShallowRef<HTMLElement | null>>
) => ComputedRef<string | undefined>

const props = defineProps<{ icon: Icon }>()
const element = useTemplateRef<HTMLElement>('element')
// VitePress 2 registers the icon for SSR and serves it on demand in dev.
// Keep the v1 module graph valid without a static import of a v2-only API.
const useIcon: UseIcon | undefined = Reflect.get(vitepress, 'useIcon')
const iconClass = useIcon?.(() => props.icon, element)
</script>

<template>
  <span v-if="typeof icon === 'object'" class="VPIcon" v-html="icon.svg" />
  <span v-else ref="element" class="VPIcon" :class="iconClass" />
</template>

<style scoped>
.VPIcon {
  display: inline-block;
  width: 1em;
  height: 1em;
}
.VPIcon :deep(svg) {
  width: 100%;
  height: 100%;
  fill: currentColor;
}
</style>
