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
  <div class="VPSocialLinks">
    <VPSocialLink
      v-for="{ link, icon, ariaLabel, target } in links"
      :key="link"
      :icon="icon"
      :link="link"
      :ariaLabel="ariaLabel"
      :target="target"
      :me="me"
    />
  </div>
</template>

<style scoped>
.VPSocialLinks {
  display: flex;
  justify-content: center;
}
</style>
