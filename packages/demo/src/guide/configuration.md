# Configuration

Keep the theme entry and the site configuration in the `.vitepress` directory at the root of your docs.

## Project structure

::: code-group

```text [JavaScript]
docs/
├─ .vitepress/
│  ├─ theme/
│  │  └─ index.js
│  └─ config.mjs
├─ index.md
└─ guide.md
```

```text [TypeScript]
docs/
├─ .vitepress/
│  ├─ theme/
│  │  └─ index.ts
│  └─ config.mts
├─ index.md
└─ guide.md
```

:::

## Theme entry

Export Carbon from `.vitepress/theme/index.js` or `.vitepress/theme/index.ts`. To add your own styles or components, see [Extending the theme](./extending-theme).

```js
import { VPCarbon } from 'vitepress-carbon'

export default VPCarbon
```

## Navigation and search

Extend Carbon’s base configuration to include its Markdown exports and appearance defaults. Set the links to match your Markdown files. A link to `/guide` opens `guide.md`.

::: code-group

```js [config.mjs]
import { defineConfig } from 'vitepress'
import baseConfig from 'vitepress-carbon/config'

const pages = [
  { text: 'Overview', link: '/' },
  { text: 'Guide', link: '/guide' }
]

export default defineConfig({
  extends: baseConfig,
  title: 'My project',
  themeConfig: {
    nav: pages,
    sidebar: [{ text: 'Docs', items: pages }],
    search: { provider: 'local' }
  }
})
```

```ts [config.mts]
import { defineConfigWithTheme } from 'vitepress'
import baseConfig, { type ThemeConfig } from 'vitepress-carbon/config'

const pages = [
  { text: 'Overview', link: '/' },
  { text: 'Guide', link: '/guide' }
]

export default defineConfigWithTheme<ThemeConfig>({
  extends: baseConfig,
  title: 'My project',
  themeConfig: {
    nav: pages,
    sidebar: [{ text: 'Docs', items: pages }],
    search: { provider: 'local' }
  }
})
```

:::

Open search with <kbd>/</kbd>, <kbd>Ctrl</kbd> + <kbd>K</kbd> or <kbd>⌘</kbd> + <kbd>K</kbd>. Use the arrow keys to select a result and press <kbd>Enter</kbd> to open it.

## Related guides

- [Configure Markdown exports](./llm-markdown-actions)
- [Create a custom layout](./custom-layouts)
- [VitePress theme options](https://vitepress.dev/reference/default-theme-config)
