---
layout: home
pageClass: docs-home

hero:
  name: VitePress Carbon
  tagline: A GitHub-style theme for VitePress. Write in Markdown and give readers familiar navigation, search and code examples.
  icon:
    src: /logo.svg
    alt: ''
  image:
    src: /bg.svg
    alt: ''
  actions:
    - theme: brand
      text: Get started
      link: /guide/getting-started
    - theme: alt
      text: View on GitHub
      link: https://github.com/brenoepics/vitepress-carbon
---

<script setup>
import { useData, withBase } from 'vitepress'
const { theme } = useData()
</script>

<div class="docs-columns">

<div class="quickstart">

## Quickstart

Add Carbon to an existing VitePress project with your package manager.

::: code-group

```sh [npm]
npm install vitepress-carbon
```

```sh [pnpm]
pnpm add vitepress-carbon
```

```sh [yarn]
yarn add vitepress-carbon
```

```sh [bun]
bun add vitepress-carbon
```

:::

Set Carbon as the default export in `.vitepress/theme/index.js`.

```js
import { VPCarbon } from 'vitepress-carbon'

export default VPCarbon
```

[Configure your site](/guide/configuration) or [start a new project](/guide/introduction#installation).

</div>

<nav class="directory" aria-label="Browse documentation">
  <div v-for="group in theme.sidebar" :key="group.text" class="directory-group">
    <h2>
      <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round">
        <path v-if="group.text === 'Guide'" d="M1 2h4q3 0 3 2.5Q8 2 11 2h4v11h-4q-2 0-3 1-1-1-3-1H1ZM8 5v9" />
        <path v-else-if="group.text === 'Theme'" d="M1 4h4m4 0h6M1 12h7m4 0h3M5 4a2 2 0 1 0 4 0 2 2 0 1 0-4 0m3 8a2 2 0 1 0 4 0 2 2 0 1 0-4 0" />
        <path v-else-if="group.text === 'Components'" d="M1 1h5v5H1zm9 0h5v5h-5zM1 10h5v5H1zm9 0h5v5h-5z" />
        <path v-else d="m5 4-4 4 4 4m6-8 4 4-4 4m-2-10-2 12" />
      </svg>
      {{ group.text }}
    </h2>
    <a v-for="item in group.items" :key="item.link" :href="withBase(item.link)">{{ item.text }}</a>
  </div>
</nav>

</div>

## Contributors

<ContributorWall />

<style>
.docs-home {
  --vp-home-hero-name-color: var(--vp-c-green-1);
}
.docs-home .docs-columns {
  display: grid;
  gap: var(--vp-space-32);
  grid-template-columns: minmax(0, 1fr);
  align-items: start;
}
.docs-home .quickstart h2 { margin-top: 0; }
.docs-home .directory {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 11rem), 1fr));
  gap: var(--vp-space-24);
}
.docs-home .directory-group h2 {
  display: flex;
  align-items: center;
  gap: var(--vp-space-8);
  font-size: var(--vp-font-size-md);
  margin: 0 0 var(--vp-space-8);
  border: none;
  padding: 0;
}
.docs-home .directory svg { color: var(--vp-c-text-2); }
.docs-home .directory a {
  display: block;
  width: fit-content;
  padding-block: var(--vp-space-4);
  font-size: var(--vp-font-size-sm);
  font-weight: 400;
  text-decoration: none;
}
.docs-home .directory a:hover { text-decoration: underline; }
@media (min-width: 960px) {
  .docs-home .docs-columns {
    grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
    gap: var(--vp-space-48);
  }
  .docs-home .directory {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    row-gap: var(--vp-space-40);
    padding-inline-start: var(--vp-space-32);
    border-inline-start: 1px solid var(--vp-c-border);
  }
}
@media (max-width: 767px) {
  .docs-home .VPHero .image { display: none; }
}
</style>
