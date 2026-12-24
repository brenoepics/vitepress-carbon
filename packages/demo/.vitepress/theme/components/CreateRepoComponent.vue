<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'

const repoUrl = 'https://github.com/brenoepics/vitepress-carbon'
const stargazersUrl = `${repoUrl}/stargazers`

const stars = ref(0)

const formattedStars = computed(() => {
  return new Intl.NumberFormat('en-US', {
    notation: stars.value >= 1000 ? 'compact' : 'standard',
    maximumFractionDigits: 1
  }).format(stars.value)
})

onMounted(async () => {
  try {
    const response = await fetch(
      'https://api.github.com/repos/brenoepics/vitepress-carbon'
    )

    if (!response.ok) {
      return
    }

    const data = await response.json()

    if (typeof data.stargazers_count === 'number') {
      stars.value = data.stargazers_count
    }
  } catch {
    // A failed request leaves the repository link usable without a count.
  }
})
</script>

<template>
  <div class="header-actions">
    <div class="github-star">
      <a
        class="star-button"
        :href="repoUrl"
        aria-label="Star brenoepics/vitepress-carbon on GitHub"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          width="16"
          height="16"
          fill="none"
          stroke="currentColor"
          stroke-width="1.25"
          stroke-linejoin="round"
        >
          <path
            d="M8 .25a.75.75 0 0 1 .673.418l1.88 3.81 4.204.611a.75.75 0 0 1 .416 1.279l-3.042 2.965.718 4.187a.75.75 0 0 1-1.088.79L8 12.347 4.24 14.31a.75.75 0 0 1-1.088-.79l.718-4.187L.827 6.368a.75.75 0 0 1 .416-1.279l4.204-.61L7.327.667A.75.75 0 0 1 8 .25Z"
          />
        </svg>
        <span>Star</span>
      </a>

      <a
        v-if="stars"
        class="star-count"
        :href="stargazersUrl"
        :aria-label="`${stars} GitHub stars`"
      >
        {{ formattedStars }}
      </a>
    </div>
  </div>
</template>

<style scoped>
.header-actions {
  display: none;
}

@media (min-width: 1100px) {
  .header-actions {
    display: flex;
  }
}

.github-star {
  display: flex;
  height: var(--vp-nav-control-height);
  align-items: stretch;
  border: 1px solid var(--vp-c-border);
  border-radius: var(--vp-radius-default);
  background-color: var(--vp-c-bg-soft);
  overflow: hidden;
}

.star-button,
.star-count {
  display: inline-flex;
  align-items: center;
  gap: var(--vp-space-6);
  padding-inline: var(--vp-space-12);
  font-size: var(--vp-font-size-sm);
  font-weight: 500;
  font-variant-numeric: tabular-nums;
}

.star-count {
  border-inline-start: 1px solid var(--vp-c-border);
}
.star-button svg {
  color: var(--vp-c-text-2);
}
.github-star a:hover {
  background-color: var(--vp-c-bg-soft-2);
}
</style>
