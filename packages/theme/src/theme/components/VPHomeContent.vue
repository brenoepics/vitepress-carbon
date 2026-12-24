<template>
  <div class="VPHomeContent vp-doc">
    <slot />
  </div>
</template>

<style scoped>
.VPHomeContent {
  margin-inline: auto;
  max-width: var(--vp-home-max-width);
  padding-inline: var(--vp-space-24);
}
@media (min-width: 768px) {
  .VPHomeContent {
    padding-inline: var(--vp-space-48);
  }
}
</style>
