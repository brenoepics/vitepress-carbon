<script setup lang="ts">
import type { GridSize } from '../composables/sponsor-grid'
import { withBase } from 'vitepress'
import { useTemplateRef } from 'vue'
import { useSponsorsGrid } from '../composables/sponsor-grid'

export interface Sponsor {
  name: string
  img: string
  url: string
}
interface Props {
  size?: GridSize
  data: Sponsor[]
}
const props = withDefaults(defineProps<Props>(), {
  size: 'medium'
})

const el = useTemplateRef<HTMLUListElement>('el')

useSponsorsGrid({ el, size: () => props.size })
</script>

<template>
  <ul class="VPSponsorsGrid vp-sponsor-grid" :class="[size]" ref="el">
    <li
      v-for="sponsor in data"
      :key="sponsor.name"
      class="vp-sponsor-grid-item"
    >
      <a
        class="vp-sponsor-grid-link no-icon"
        :href="withBase(sponsor.url)"
        target="_blank"
        rel="sponsored noopener"
      >
        <article class="vp-sponsor-grid-box">
          <img
            class="vp-sponsor-grid-image"
            :src="withBase(sponsor.img)"
            :alt="sponsor.name"
          />
        </article>
      </a>
    </li>
  </ul>
</template>
