<script setup lang="ts">
import { useRoute } from 'vitepress'
import { computed } from 'vue'
import { useData } from '../composables/data'
import { useEditLink } from '../composables/edit-link'
import { useSidebar } from '../composables/sidebar'
import { hasActiveLink } from '../support/sidebar'
import VPDocAside from './VPDocAside.vue'
import VPDocFooter from './VPDocFooter.vue'
import VPIconEdit from './icons/VPIconEdit.vue'
import VPLlmsPageActions from './VPLlmsPageActions.vue'
import VPLink from './VPLink.vue'

const { theme, page, frontmatter, site } = useData()

const editLink = useEditLink()

const hasEditLink = computed(() => {
  return theme.value.editLink && frontmatter.value.editLink !== false
})
const hasLlmsPageActions = computed(() => {
  return theme.value.llms?.pageActions !== false
})
const route = useRoute()
const { hasSidebar, hasAside, leftAside, sidebarGroups } = useSidebar()

const section = computed(
  () =>
    sidebarGroups.value.find((group) =>
      hasActiveLink(page.value.relativePath, group)
    )?.text
)

const pageName = computed(() => {
  // An unknown mount path must not affect the SSR and client class names.
  const path =
    site.value.base === './'
      ? '/' +
        page.value.relativePath
          .replace(/(^|\/)index\.md$/, '$1')
          .replace(/\.md$/, '')
      : route.path
  return path.replace(/[./]+/g, '_').replace(/_html$/, '')
})
</script>

<template>
  <div
    class="VPDoc"
    :class="{ 'has-sidebar': hasSidebar, 'has-aside': hasAside }"
  >
    <slot name="doc-top" />
    <div class="container">
      <aside v-if="hasAside" class="aside" :class="{ 'left-aside': leftAside }">
        <VPDocAside>
          <template #aside-top>
            <slot name="aside-top" />
          </template>
          <template #aside-bottom>
            <slot name="aside-bottom" />
          </template>
          <template #aside-outline-before>
            <slot name="aside-outline-before" />
          </template>
          <template #aside-outline-after>
            <slot name="aside-outline-after" />
          </template>
          <template #aside-ads-before>
            <slot name="aside-ads-before" />
          </template>
          <template #aside-ads-after>
            <slot name="aside-ads-after" />
          </template>
        </VPDocAside>
      </aside>

      <div class="content">
        <div class="content-container">
          <div class="article">
            <div
              class="content-top"
              v-if="page.title || hasEditLink || hasLlmsPageActions"
            >
              <nav
                v-if="page.title"
                aria-label="Breadcrumb"
                class="content-file"
              >
                <ul role="list" class="content-ul">
                  <li class="content-box">
                    <a
                      href="#"
                      class="content-box-item"
                      aria-current="page"
                      :title="page.title"
                    >
                      <svg
                        viewBox="0 0 16 16"
                        width="16"
                        height="16"
                        fill="currentColor"
                        class="content-box-icon"
                        aria-hidden="true"
                      >
                        <path
                          d="M0 1.75A.75.75 0 0 1 .75 1h4.253c1.227 0 2.317.59 3 1.501A3.743 3.743 0 0 1 11.006 1h4.245a.75.75 0 0 1 .75.75v10.5a.75.75 0 0 1-.75.75h-4.507a2.25 2.25 0 0 0-1.591.659l-.622.621a.75.75 0 0 1-1.06 0l-.622-.621A2.25 2.25 0 0 0 5.258 13H.75a.75.75 0 0 1-.75-.75Zm7.251 10.324.004-5.073-.002-2.253A2.25 2.25 0 0 0 5.003 2.5H1.5v9h3.757a3.75 3.75 0 0 1 1.994.574ZM8.755 4.75l-.004 7.322a3.752 3.752 0 0 1 1.992-.572H14.5v-9h-3.495a2.25 2.25 0 0 0-2.25 2.25Z"
                        ></path>
                      </svg>
                      <span v-if="section" class="section">{{ section }}</span>
                      <span v-if="section" class="separator" aria-hidden="true"
                        >/</span
                      >
                      <span class="content-box-text">{{ page.title }}</span>
                    </a>
                  </li>
                </ul>
              </nav>
              <VPLlmsPageActions v-if="hasLlmsPageActions" />
              <VPLink
                v-if="hasEditLink"
                class="edit-link-button"
                :href="editLink.url"
                :no-icon="true"
                :aria-label="editLink.text"
                :title="editLink.text"
              >
                <VPIconEdit class="content-box-icon" aria-hidden="true" />
              </VPLink>
            </div>
            <slot name="doc-before" />
            <main class="main">
              <Content
                class="vp-doc"
                :class="[
                  pageName,
                  theme.externalLinkIcon && 'external-link-icon-enabled'
                ]"
              />
            </main>
          </div>
          <VPDocFooter>
            <template #doc-footer-before>
              <slot name="doc-footer-before" />
            </template>
          </VPDocFooter>
          <slot name="doc-after" />
        </div>
      </div>
    </div>
    <slot name="doc-bottom" />
  </div>
</template>

<style scoped>
.VPDoc {
  padding: var(--vp-space-8) var(--vp-space-16) var(--vp-space-32);
  width: 100%;
}

.container {
  display: flex;
  justify-content: center;
  align-items: flex-start;
  gap: var(--vp-doc-aside-gap);
}

.aside {
  display: none;
  order: 1;
  position: sticky;
  top: calc(
    var(--vp-nav-height) + var(--vp-layout-top-height, 0px) +
      var(--vp-doc-top-height, 0px) + var(--vp-space-32)
  );
  flex: 0 0 var(--vp-doc-aside-width);
  width: var(--vp-doc-aside-width);
  max-height: calc(
    100vh - var(--vp-nav-height) - var(--vp-layout-top-height, 0px) -
      var(--vp-doc-top-height, 0px) - var(--vp-space-64)
  );
  overflow: auto;
  scrollbar-width: thin;
}

.left-aside {
  order: -1;
}

.content {
  width: 100%;
  min-width: 0;
  max-width: var(--vp-doc-content-max-width);
}

.content-container {
  max-width: var(--vp-doc-content-max-width);
}

.main {
  padding-block: var(--vp-space-24) var(--vp-space-8);
}

.main :deep(.vp-doc > div > :last-child) {
  margin-bottom: 0;
}

.content-top {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--vp-space-8);
  flex-wrap: wrap;
  padding-block: var(--vp-space-8);
  border-bottom: 1px solid var(--vp-c-border);
}

.content-top > .VPLlmsPageActions {
  max-width: 60%;
}

.content-file {
  display: flex;
  flex: 1 1 0;
  min-width: 0;
  overflow: hidden;
}

.content-ul,
.content-box {
  display: flex;
  min-width: 0;
  max-width: 100%;
  overflow: hidden;
}

.content-box-item {
  display: inline-flex;
  align-items: center;
  gap: var(--vp-space-8);
  min-width: 0;
  min-height: var(--vp-nav-control-height);
  font-size: var(--vp-font-size-sm);
  border-radius: var(--vp-radius-default);
}

.content-file .content-box-item {
  max-width: 100%;
  overflow: hidden;
}

.section,
.separator {
  display: none;
  color: var(--vp-c-text-2);
}

.content-box-text,
.section {
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.content-box-text {
  font-weight: 600;
}

.content-box-item:hover .content-box-text {
  text-decoration: underline;
}

.content-box-icon {
  flex: 0 0 auto;
  width: var(--vp-space-16);
  height: var(--vp-space-16);
  fill: currentColor;
  color: var(--vp-c-text-2);
}

.edit-link-button {
  display: grid;
  place-items: center;
  width: var(--vp-nav-control-height);
  height: var(--vp-nav-control-height);
  border-radius: var(--vp-radius-default);
}

.edit-link-button:hover {
  background-color: var(--color-action-list-item-default-hover-bg);
}

.edit-link-button:hover .content-box-icon {
  color: var(--vp-c-text-1);
}

@media (min-width: 768px) {
  .VPDoc {
    padding: var(--vp-space-32);
  }

  .article {
    border: 1px solid var(--vp-c-border);
    border-radius: var(--vp-radius-default);
  }

  .content-top {
    padding-inline: var(--vp-space-16);
  }

  .section,
  .separator {
    display: inline;
  }

  .section {
    max-width: 40%;
  }

  .main {
    padding: var(--vp-space-32);
  }
}

@media (min-width: 1280px) {
  .aside {
    display: block;
  }
}
</style>
