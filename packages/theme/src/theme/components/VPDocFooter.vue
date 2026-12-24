<script setup lang="ts">
import { computed } from 'vue'
import { useData } from '../composables/data'
import { usePrevNext } from '../composables/prev-next'
import VPDocFooterLastUpdated from './VPDocFooterLastUpdated.vue'
import VPLink from './VPLink.vue'

const { theme, page, frontmatter } = useData()

const control = usePrevNext()

const hasLastUpdated = computed(() => {
  return page.value.lastUpdated && frontmatter.value.lastUpdated !== false
})
</script>

<template>
  <footer class="VPDocFooter">
    <slot name="doc-footer-before" />
    <VPDocFooterLastUpdated v-if="hasLastUpdated" />
    <nav
      aria-label="Page navigation"
      v-if="control.prev?.link || control.next?.link"
      class="prev-next"
      :class="{
        'has-prev': !!control.prev?.link,
        'has-next': !!control.next?.link
      }"
    >
      <div v-if="control.prev?.link" class="pager">
        <VPLink
          class="pager-link prev"
          :href="control.prev.link"
          :target="control.prev.target"
          :rel="control.prev.rel"
        >
          <span
            class="desc"
            v-html="
              typeof theme.docFooter?.prev === 'string'
                ? theme.docFooter.prev
                : 'Previous page'
            "
          ></span>
          <span class="title-row">
            <svg
              aria-hidden="true"
              class="pager-icon"
              viewBox="0 0 16 16"
              width="16"
              height="16"
              fill="currentColor"
            >
              <path
                d="M7.78 12.78a.75.75 0 0 1-1.06 0L2.47 8.53a.75.75 0 0 1 0-1.06l4.25-4.25a.75.75 0 1 1 1.06 1.06L4.81 7.25H13.5a.75.75 0 0 1 0 1.5H4.81l2.97 2.97a.75.75 0 0 1 0 1.06Z"
              />
            </svg>
            <span class="title" dir="auto" v-html="control.prev.text"></span>
          </span>
        </VPLink>
      </div>
      <div v-if="control.next?.link" class="pager">
        <VPLink
          class="pager-link next"
          :href="control.next.link"
          :target="control.next.target"
          :rel="control.next.rel"
        >
          <span
            class="desc"
            v-html="
              typeof theme.docFooter?.next === 'string'
                ? theme.docFooter.next
                : 'Next page'
            "
          ></span>
          <span class="title-row">
            <span class="title" dir="auto" v-html="control.next.text"></span>
            <svg
              aria-hidden="true"
              class="pager-icon"
              viewBox="0 0 16 16"
              width="16"
              height="16"
              fill="currentColor"
            >
              <path
                d="M8.22 12.78a.75.75 0 0 0 1.06 0l4.25-4.25a.75.75 0 0 0 0-1.06L9.28 3.22a.75.75 0 1 0-1.06 1.06l2.97 2.97H2.5a.75.75 0 0 0 0 1.5h8.69l-2.97 2.97a.75.75 0 0 0 0 1.06Z"
              />
            </svg>
          </span>
        </VPLink>
      </div>
    </nav>
  </footer>
</template>

<style scoped>
.VPDocFooter {
  font-size: var(--vp-font-size-sm);
  color: var(--vp-c-text-2);
}

.VPLastUpdated {
  margin-top: var(--vp-space-12);
  font-size: var(--vp-font-size-xs);
}

.prev-next {
  display: flex;
  flex-direction: column;
  gap: var(--vp-space-16);
  border-top: 1px solid var(--vp-c-divider);
  margin-top: var(--vp-space-24);
  padding-top: var(--vp-space-16);
}

.pager {
  display: flex;
  min-width: 0;
}

.pager-link {
  display: flex;
  flex-direction: column;
  gap: var(--vp-space-4);
  min-width: 0;
  max-width: 100%;
  border-radius: var(--vp-radius-default);
  overflow-wrap: anywhere;
}

.pager-link.next,
.prev-next.has-next:not(.has-prev) .pager {
  margin-inline-start: auto;
  text-align: end;
}

.title-row {
  display: flex;
  align-items: center;
  gap: var(--vp-space-8);
  font-size: var(--vp-font-size-md);
  font-weight: 600;
  color: var(--vp-c-brand-1);
}

.next .title-row {
  justify-content: flex-end;
}

.pager-icon {
  flex: 0 0 auto;
  transform: scaleX(var(--vp-direction-multiplier, 1));
}

.pager-link:hover .title {
  text-decoration: underline;
}

@media (min-width: 768px) {
  .prev-next {
    flex-direction: row;
    gap: var(--vp-space-24);
    border-top: 0;
    padding-top: 0;
  }

  .pager {
    flex: 1 1 0;
  }
}
</style>
