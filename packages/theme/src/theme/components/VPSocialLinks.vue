<script lang="ts" setup>
import type { CarbonTheme } from '../CarbonTheme.js'
import VPSocialLink from './VPSocialLink.vue'

withDefaults(
  defineProps<{
    links: CarbonTheme.SocialLink[]
    me?: boolean
  }>(),
  { me: true }
)
</script>

<template>
  <ul class="VPSocialLinks">
    <li v-for="{ link, icon, ariaLabel, target } in links" :key="link">
      <VPSocialLink
        :icon="icon"
        :link="link"
        :ariaLabel="ariaLabel"
        :target="target"
        :me="me"
      />
    </li>
  </ul>
</template>

<style scoped>
.VPSocialLinks {
  display: flex;
  justify-content: center;
}

.vp-doc .VPSocialLinks,
.vp-doc .VPSocialLinks > li {
  list-style: none;
  padding: 0;
  margin: 0;
}
</style>
