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

## Customize navigation

As the window narrows, Carbon moves links that no longer fit into the overflow menu.
Use `themeConfig` to give each control a name in your site's language. Set a recovery link for missing pages so readers can return to the guide.

```ts
import type { ThemeConfig } from 'vitepress-carbon/config'

const themeConfig = {
  navMenuLabel: 'Documentation',
  mobileMenuLabel: 'Open navigation',
  extraMenuLabel: 'More links',
  skipToContentLabel: 'Skip to the article',
  notFound: { link: '/guide', linkText: 'Read the guide' },
  gradedContainers: true
} satisfies ThemeConfig
```

With `gradedContainers` enabled, danger, warning and caution use red, orange and yellow respectively. The default preserves the existing Carbon colors.

## Using VitePress 2

The demo runs on VitePress 1.6.4. To try the VitePress 2 prerelease, install
`vitepress@2.0.0-alpha.21` in your docs project and keep your current Carbon
theme entry. VitePress 2 adds Markdown options for task lists, footnotes and
translated copy buttons. Add these options to the site config alongside `themeConfig`.

```ts
markdown: {
  footnote: true,
  tasklist: true,
  codeCopyButton: { tooltipText: 'Copy example', copiedText: 'Copied!' }
}
```

- For a custom layout, import `useLayout` from `vitepress-carbon` in setup to read the current sidebar, outline headers and page layout.
- To use your own fonts, change your theme import to `vitepress-carbon/without-fonts`. This entry omits the bundled font files.
- For detailed local results, set `search` to `{ provider: 'local', options: { detailedView: 'auto' } }`. Carbon loads excerpts from the built pages as needed.
- If you have an Algolia DocSearch assistant, use `search.provider: 'algolia'`, supply the public search credentials and assistant ID in `search.options`, and choose `mode` from `modal`, `sidePanel`, `hybrid` or `auto`. Keep admin keys out of site configuration.

## Related guides

- [Configure Markdown exports](./llm-markdown-actions)
- [Create a custom layout](./custom-layouts)
- [VitePress theme options](https://vitepress.dev/reference/default-theme-config)
