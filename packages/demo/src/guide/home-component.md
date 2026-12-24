# Home Page

Set `layout: home` in the frontmatter of your site’s `index.md`. The theme renders the hero, any featured links and then the Markdown below the frontmatter.

## Add a hero and featured links

Choose destinations that exist in your project. The following example links to two guides and shows the install command below them.

```md
---
layout: home
hero:
  name: My project
  tagline: A toolkit for publishing Markdown documentation.
  actions:
    - theme: brand
      text: Get started
      link: /guide/getting-started
    - theme: alt
      text: Configuration
      link: /guide/configuration
features:
  - title: Set up your project
    details: Install the theme and preview your first page.
    link: /guide/getting-started
  - title: Customize navigation
    details: Organize your pages and enable local search.
    link: /guide/configuration
---

## Install

Run `npm install vitepress-carbon` in your project directory.
```

## Add an image

Place an image in your public directory, then set `hero.image`. Supply alternative text for meaningful images and an empty string for decorative artwork.

```yaml
hero:
  name: My project
  image:
    src: /project.svg
    alt: ''
```

## Customize the highlight

Place your logo in the public directory and set `hero.icon` to add a highlight beside the project name. Leave `alt` empty if the name already identifies your project.

```yaml
hero:
  name: My project
  icon:
    src: /logo.svg
    alt: ''
```

The logo pulses twice when you hover over the hero or focus a link inside it. With reduced motion enabled, the glow stays still. On narrow screens only the title glow remains.

Use `--vp-home-hero-glow` to tint the glow behind the name and artwork. Set `--vp-home-hero-name-color` separately to change the lettering.

The standalone `VPHighlight` component accepts a `glowingIcon` color. Use a theme token so the highlight adapts to both appearances.

```vue
<script setup>
import { VPHighlight } from 'vitepress-carbon/components'
</script>

<template>
  <VPHighlight
    :icon="{ src: '/logo.svg', alt: '' }"
    glowingIcon="var(--vp-c-green-1)"
  />
</template>
```

For more control, see the [home layout slots](./custom-layouts#layout-home).
