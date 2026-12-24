# Getting Started

Add Carbon to an existing VitePress site. To start from scratch, [create a new project](./introduction#installation) first.

## Prerequisites

Use [Node.js](https://nodejs.org/) 22.18 or later and open a terminal in the directory containing your VitePress project’s `package.json`.

## Install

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

## Enable the theme

Create `.vitepress/theme/index.js` inside your docs directory. If you already have a custom theme, [extend Carbon](./extending-theme) to keep your changes.

```js
import { VPCarbon } from 'vitepress-carbon'

export default VPCarbon
```

## Preview your site

Run your existing VitePress development script. For a site in `docs/`, you can also run the following command from the project root.

```sh
npx vitepress dev docs
```

Open the local URL printed in your terminal, then [configure navigation and search](./configuration).

## References

- [Using a custom theme in VitePress](https://vitepress.dev/guide/custom-theme#using-a-custom-theme)
- [Extending the default theme in VitePress](https://vitepress.dev/guide/extending-default-theme)
