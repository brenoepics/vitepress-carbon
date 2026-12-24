<script lang="ts" setup>
import { computed } from 'vue'
import { createSearchTranslate } from '../support/translation'
import type { ButtonTranslations } from '../../vp-node'

const props = defineProps<{ text?: string; label?: string }>()
const defaultTranslations: { button: ButtonTranslations } = {
  button: {
    buttonText: 'Search docs'
  }
}

const translate = createSearchTranslate(defaultTranslations)
const buttonText = computed(() => props.text ?? translate('button.buttonText'))
</script>

<template>
  <button
    type="button"
    class="DocSearch DocSearch-Button"
    aria-keyshortcuts="/ Control+k Meta+k"
    aria-haspopup="dialog"
    :aria-label="label || translate('button.buttonAriaLabel') || buttonText"
  >
    <span class="DocSearch-Button-Container">
      <svg
        class="DocSearch-Search-Icon"
        aria-hidden="true"
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 16 16"
        width="16"
        height="16"
      >
        <path
          d="M10.68 11.74a6 6 0 0 1-7.922-8.982 6 6 0 0 1 8.982 7.922l3.04 3.04a.749.749 0 0 1-.326 1.275.749.749 0 0 1-.734-.215ZM11.5 7a4.499 4.499 0 1 0-8.997 0A4.499 4.499 0 0 0 11.5 7Z"
        ></path>
      </svg>
      <span class="DocSearch-Button-Placeholder">{{ buttonText }}</span>
    </span>
    <kbd class="shortcut" aria-hidden="true">/</kbd>
  </button>
</template>

<style>
/* Below the menu breakpoint this is an icon button on the same 32px box as
   the hamburger beside it — not a 48x55 slab. */
/* Keep the navbar controls above DocSearch's `all: unset` and default border,
   including when the provider stylesheet loads after the theme. */
.VPNavBarSearch .DocSearch-Button {
  display: flex;
  justify-content: center;
  align-items: center;
  flex: 0 0 auto;
  /* @docsearch/css resets this to content-box, which made the border add 2px
     on top of the shared control height. */
  box-sizing: border-box;
  margin: 0;
  padding: 0;
  width: var(--vp-nav-control-height);
  height: var(--vp-nav-control-height);
  border: 1px solid transparent;
  border-radius: var(--vp-nav-control-radius);
  background: transparent;
  /* Otherwise this inherits docsearch's own 16px / purple defaults. */
  font-size: var(--vp-font-size-sm);
  font-weight: 400;
  color: var(--vp-c-nav-text);
  transition: 80ms cubic-bezier(0.33, 1, 0.68, 1);
  transition-property: color, background-color, box-shadow, border-color;
}

.VPNavBarSearch .DocSearch-Button:hover {
  background-color: var(--vp-c-nav-hover-bg);
  border-color: var(--vp-c-nav-hover-border);
}

.VPNavBarSearch .DocSearch-Button:focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 1px;
}

.VPNavBarSearch .DocSearch-Button:focus:not(:focus-visible) {
  outline: none !important;
}

@media (min-width: 768px) {
  .VPNavBarSearch .DocSearch-Button {
    justify-content: flex-start;
    border-color: var(--vp-c-border);
    line-height: 20px;
    /* The wrapper owns the width cap — see VPNavBarSearch. */
    width: 100%;
    max-width: 100%;
    height: var(--vp-nav-control-height);
    padding: 0 var(--vp-space-8);
  }
}

.DocSearch-Button .DocSearch-Button-Container {
  display: flex;
  align-items: center;
  flex: 1;
  min-width: 0;
  justify-content: center;
}

.DocSearch-Button .DocSearch-Search-Icon {
  flex-shrink: 0;
  width: 16px;
  height: 16px;
  color: var(--vp-c-nav-title);
  fill: currentColor;
  transition: 80ms cubic-bezier(0.33, 1, 0.68, 1);
  transition-property: color, background-color, box-shadow, border-color;
}

@media (min-width: 768px) {
  .DocSearch-Button .DocSearch-Button-Container {
    justify-content: flex-start;
  }
  .DocSearch-Button .DocSearch-Search-Icon {
    margin-inline-end: var(--vp-space-8);
    width: 16px;
    height: 16px;
    color: var(--vp-c-nav-text);
  }
}

.DocSearch-Button .DocSearch-Button-Placeholder {
  display: none;
  padding-inline-end: var(--vp-space-8);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: var(--vp-font-size-sm);
  font-weight: 400;
  color: var(--vp-c-nav-text);
  transition: 80ms cubic-bezier(0.33, 1, 0.68, 1);
  transition-property: color, background-color, box-shadow, border-color;
}

@media (min-width: 768px) {
  .DocSearch-Button .DocSearch-Button-Placeholder {
    display: inline-block;
  }
}

.DocSearch-Button .shortcut {
  display: none;
}

@media (min-width: 768px) {
  .DocSearch-Button .shortcut {
    display: grid;
    place-items: center;
    width: var(--vp-space-16);
    height: var(--vp-space-20);
    border: 1px solid var(--vp-c-border);
    border-radius: var(--vp-radius-small);
    line-height: 1;
    font-size: var(--vp-font-size-xs);
    font-family: var(--vp-font-family-base);
  }
}
</style>
