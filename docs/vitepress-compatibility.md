# Carbon and VitePress 2

Carbon works with the stable VitePress 1 line and the VitePress 2 prerelease. The demo stays on **1.6.4**. The comparison below uses **2.0.0-alpha.21** and its [default theme declarations](https://github.com/vuejs/vitepress/blob/v2.0.0-alpha.21/types/default-theme.d.ts). A later prerelease may change these APIs.

Existing sites can keep their named `VPCarbon` import. To try v2, change the VitePress version in the site, leave the Carbon entry in place, and follow the [configuration guide](../packages/demo/src/guide/configuration.md#using-vitepress-2). Keep the site's own `base`, locale paths and search configuration.

## Theme APIs

| VitePress feature           | Carbon behavior                                                                                                                                                                                           |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Theme and application setup | The default export registers `Badge` if the app has no component with that name. The named `VPCarbon` leaves registration to the site.                                                                    |
| Fonts                       | The main entry bundles Mona Sans. `vitepress-carbon/without-fonts` exposes the same theme and components without loading font files.                                                                      |
| Components                  | Both entries export all 19 public v2 theme components. Existing imports from `vitepress-carbon/components` still work.                                                                                    |
| TypeScript                  | Use `ThemeConfig` with `defineConfigWithTheme`. `CarbonTheme` and its `DefaultTheme` alias expose nested types.                                                                                           |
| Layout state                | `useLayout()` shares the page, sidebar, aside, outline and local navigation state with slots and wrappers. Check `header.element` before DOM access because server-rendered headings have no element yet. |
| Layout slots                | All 34 named slots are available. Carbon also supports `nav-bar-content-menu-after`.                                                                                                                      |
| Page layouts                | Use `doc`, `page`, `home`, a registered custom layout or `layout: false` for bare content. Per-page visibility settings and `pageClass` still apply.                                                      |
| Home hero                   | Text-only headings, themed images, actions and custom image, info and action slots work.                                                                                                                  |
| Feature grid                | Linked cards expose a single keyboard stop. Icons accept markup, images and light/dark variants. Details also accept an array.                                                                            |
| Team and sponsors           | Team pages, sections, member cards, social links, sponsor tiers and home or aside sponsors adapt to available space.                                                                                      |
| Carbon Ads                  | Configure placement, code and format. The ad script loads when the aside becomes visible. Ad delivery depends on the external service.                                                                    |

## Navigation and reading

| VitePress feature           | Carbon behavior                                                                                                                                                         |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Branding                    | `logo`, `logoLink` and `siteTitle` support themed images, custom destinations and hidden titles.                                                                        |
| Navigation                  | Links accept a string or a page callback. Groups, custom components, active matches, targets and overflow menus work on desktop and mobile.                             |
| Sidebar                     | Single and path-based sidebars support nested items, base paths, collapsed groups, active anchors and custom footer labels.                                             |
| Article outline             | Choose a heading level, range or `deep`. Headings from slots participate. Header anchors, badges and footnote references stay out of the title.                         |
| Aside and local navigation  | Choose left, right or hidden. The mobile outline scrolls past the sticky bars and moves focus to the selected heading.                                                  |
| Previous and next           | Configure site labels, per-page destinations or disabled links. Multiple anchors on one page count as one pager destination.                                            |
| Edit links                  | URL patterns and callbacks work. Carbon places editing in the article toolbar.                                                                                          |
| Last updated                | Supports browser or forced page locale, custom formatting and legacy labels. Carbon keeps its short date and time default.                                              |
| Footer and 404              | Footer message and copyright, custom missing-page text, recovery link and the `not-found` slot are available.                                                           |
| Language switcher           | `i18nRouting` supports the corresponding page, locale home or a resolver. Locale links include language and direction metadata.                                         |
| Direction and accessibility | Localize menu, overflow, language, skip, back-to-top and appearance controls. RTL mirrors navigation controls and list indentation. Code stays LTR.                     |
| Appearance                  | Light and dark palettes use Carbon tokens. Extending the Carbon base configuration sets the initial appearance to dark.                                                 |
| Icons and external links    | SVG objects and bundled social icons work on v1. Additional named icon collections require the v2 icon service. External arrows skip images, SVGs and `.no-icon` links. |

## Search, Markdown and the framework

| VitePress feature                     | Carbon behavior                                                                                                                                                                                                                  |
| ------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Local search                          | Uses the VitePress index, locale-specific MiniSearch options, translated controls and keyboard navigation. Detailed results load and cache excerpts from the built pages.                                                        |
| Algolia DocSearch                     | Supports the keyword modal, Ask AI, side panel, hybrid and automatic modes. Use a public search key. Live results require a configured index and assistant.                                                                      |
| Code examples                         | Shiki colors, line numbers, highlights, diffs, warnings, errors, code groups and copy feedback work. Focused examples reveal surrounding lines on hover or keyboard focus. Touch and high-contrast readers see the full example. |
| Markdown containers                   | Custom blocks, GitHub alerts, details, badges and `gradedContainers` use Carbon styles.                                                                                                                                          |
| Task lists, footnotes and copy labels | VitePress 2 generates the markup with `markdown.tasklist`, `markdown.footnote` and `markdown.codeCopyButton`. Carbon styles it. These options require v2.                                                                        |
| Math                                  | The v1 demo uses `markdown-it-mathjax3` 4.x for SVG rendering. The theme keeps its optional 4.x and 5.x peer ranges. Match the plugin version to the site’s VitePress version.                                                   |
| Routing and page data                 | VitePress supplies clean URLs, base paths, rewrites, dynamic routes, data loaders, frontmatter and runtime APIs.                                                                                                                 |
| Build and Markdown plugins            | VitePress owns Markdown extensions, code imports, asset handling, SSR, site maps, Vite configuration and build hooks. Their availability follows the installed engine.                                                           |
| Carbon additions                      | The base configuration generates Markdown exports and LLM indexes. The demo and CLI can draft a site from a public GitHub repository using a provider selected by the maintainer.                                                |

## Reproduce the checks

Run these commands from the repository root with Node 22.18 or newer and pnpm 9.9.0.

```sh
pnpm install --frozen-lockfile
pnpm check
pnpm test
pnpm build
pnpm test:compat
pnpm exec playwright install chromium
pnpm test:e2e --workers=2
pnpm audit
pnpm audit --prod
```

`pnpm test:compat` installs two temporary sites outside the workspace. It checks the distributed declarations with `skipLibCheck: false`, compares public export and option names and layout slots against the installed v2 package, and renders both sites at `/handbook/`. It requires registry access on the first run. This checks API coverage and representative pages. It cannot guarantee every combination of third-party plugins and options.

## Strict type checking and dependency scope

The [consumer fixture](../scripts/verify-vitepress.mjs) lists the ambient declarations for VueUse, DocSearch and the v2 Temporal API. VitePress 1.6.4 bundles a circular Markdown token type. For a fully checked 1.6.4 project using pnpm 9, copy the [declaration fix](../patches/vitepress@1.6.4.patch) to the same path in your project and add this entry to its root `package.json`.

```json
{
  "pnpm": {
    "patchedDependencies": {
      "vitepress@1.6.4": "patches/vitepress@1.6.4.patch"
    }
  }
}
```

The patch changes only a type alias. VitePress 2 does not need it. Workspace overrides and patches do not propagate to downstream projects. Audit your own lockfile separately. The repository's [DOM compatibility patch](../patches/domutils@4.1.2.patch) restores six legacy type-guard exports for the MathJax 4.x plugin's CSS inliner while keeping the fixed DOM traversal implementation.
