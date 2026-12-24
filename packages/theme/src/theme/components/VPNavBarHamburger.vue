<script lang="ts" setup>
defineProps<{
  active: boolean
}>()

defineEmits<(e: 'click') => void>()
</script>

<template>
  <button
    type="button"
    class="VPNavBarHamburger"
    :class="{ active }"
    aria-label="mobile navigation"
    :aria-expanded="active"
    aria-controls="VPNavScreen"
    @click="$emit('click')"
  >
    <span class="container">
      <span class="top" />
      <span class="middle" />
      <span class="bottom" />
    </span>
  </button>
</template>

<style scoped>
.VPNavBarHamburger {
  display: grid;
  place-items: center;
  width: var(--vp-nav-control-height);
  height: var(--vp-nav-control-height);
  border: 1px solid var(--vp-c-border);
  border-radius: var(--vp-nav-control-radius);
  color: var(--vp-c-nav-title);
}

.VPNavBarHamburger:hover,
.VPNavBarHamburger.active {
  background-color: var(--vp-c-nav-hover-bg);
}

@media (min-width: 768px) {
  .VPNavBarHamburger {
    display: none;
  }
}

.container {
  display: grid;
  gap: var(--vp-space-4);
  width: var(--vp-space-16);
}

.container > span {
  height: var(--vp-space-2);
  background-color: currentColor;
  border-radius: var(--vp-radius-small);
  transition: transform 0.15s;
}

.active .top {
  transform: translateY(var(--vp-space-6)) rotate(45deg);
}

.active .middle {
  transform: scaleX(0);
}

.active .bottom {
  transform: translateY(calc(-1 * var(--vp-space-6))) rotate(-45deg);
}
</style>
