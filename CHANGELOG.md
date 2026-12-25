# Changelog

## 2.0.0

Carbon 2 brings GitHub-style navigation to your docs and can draft a site from a public GitHub repository.

### Upgrading from 1.x

**Upgrade Node.js to 22.18.0 or newer** on developer machines and build runners before installing the theme or CLI. Both packages drop support for Node.js 20. Sites that still need Node.js 20 can stay on `vitepress-carbon@1.7.0` and `vpcar@1.5.1`.

You can keep VitePress 1.5 or newer on the 1.x line. Carbon also supports VitePress 2.0.0-alpha.21. A VitePress major upgrade is optional.

```sh
pnpm add -D vitepress-carbon@2
pnpm dlx vpcar@2 --help
```

### Theme and documentation

- Navigate with a responsive header, keyboard-accessible menus and search, and a compact article toolbar. Markdown rendering now covers task lists, footnotes and focused code lines.
- Use typed components and layout slots, customize search and language routing, or import `vitepress-carbon/without-fonts` to supply your own fonts.
- Set `hero.icon` to light up the project title and logo. The effect respects reduced motion.

### Generate a site

Use the [browser generator](https://carbon.breno.tech/generate) or run `pnpm dlx vpcar@2 generate https://github.com/owner/repo --provider openai` with your provider key set in the environment. OpenAI, Anthropic and Gemini are supported. Review the generated Markdown before publishing it.

Generated projects keep VitePress 1, select a patched Vite version and accept Carbon 2. New GitHub Pages workflows from `vpcar init` use Node.js 24.

### For contributors

The workspace build reports four stages and keeps diagnostics visible. Use `pnpm build:verbose` for the full asset list and per-page logs.

[Theme changelog](https://github.com/brenoepics/vitepress-carbon/blob/2.0.0/packages/theme/CHANGELOG.md) · [CLI changelog](https://github.com/brenoepics/vitepress-carbon/blob/2.0.0/packages/cli/CHANGELOG.md) · [All changes since 1.7.0](https://github.com/brenoepics/vitepress-carbon/compare/1.7.0...2.0.0)

## v1.4.1

[compare changes](https://github.com/brenoepics/vitepress-carbon/compare/v1.4.0...v1.4.1)

### 🚀 Enhancements

- ⚠️ Js support ([829c285](https://github.com/brenoepics/vitepress-carbon/commit/829c285))
- Eslint ([aa53fe0](https://github.com/brenoepics/vitepress-carbon/commit/aa53fe0))
- Eslint custom rules ([277683e](https://github.com/brenoepics/vitepress-carbon/commit/277683e))

### 🩹 Fixes

- Remove `DefaultTheme` usage and fix conflicts ([7720c19](https://github.com/brenoepics/vitepress-carbon/commit/7720c19))

#### ⚠️ Breaking Changes

- ⚠️ Js support ([829c285](https://github.com/brenoepics/vitepress-carbon/commit/829c285))

### ❤️ Contributors

- Breno A. ([@brenoepics](http://github.com/brenoepics))

## v1.4.0

[compare changes](https://github.com/brenoepics/vitepress-carbon/compare/1.3.3...v1.4.0)

### 🚀 Enhancements

- Add templates package ([59dc6a6](https://github.com/brenoepics/vitepress-carbon/commit/59dc6a6))
- Add cli package ([8dd5ce4](https://github.com/brenoepics/vitepress-carbon/commit/8dd5ce4))
- Vpcar CLI tool ([9e072ac](https://github.com/brenoepics/vitepress-carbon/commit/9e072ac))

### 🩹 Fixes

- Add demo config files ([6e28781](https://github.com/brenoepics/vitepress-carbon/commit/6e28781))
- Add `vite` and extend searchForWorkspaceRoot ([4b5e287](https://github.com/brenoepics/vitepress-carbon/commit/4b5e287))
- Add missing dependencies ([ebbe979](https://github.com/brenoepics/vitepress-carbon/commit/ebbe979))

### 📖 Documentation

- Improve how to get started ([5ed7638](https://github.com/brenoepics/vitepress-carbon/commit/5ed7638))
- Add create repo button ([77d0ab0](https://github.com/brenoepics/vitepress-carbon/commit/77d0ab0))

### 🏡 Chore

- Bump vitepress dependency ([9de56f3](https://github.com/brenoepics/vitepress-carbon/commit/9de56f3))
- **deps-dev:** Bump @types/node from 20.16.1 to 22.4.1 ([a67296c](https://github.com/brenoepics/vitepress-carbon/commit/a67296c))
- Migrate to pnpm and monorepo structure ([63647d1](https://github.com/brenoepics/vitepress-carbon/commit/63647d1))
- Migrate to pnpm and monorepo structure ([65026cc](https://github.com/brenoepics/vitepress-carbon/commit/65026cc))
- Un-ignore `pnpm-lock.yml` ([92d9a5e](https://github.com/brenoepics/vitepress-carbon/commit/92d9a5e))
- Un-ignore `pnpm-lock.yml` ([96f7787](https://github.com/brenoepics/vitepress-carbon/commit/96f7787))
- Bump `pnpm-lock.yml` ([b6453eb](https://github.com/brenoepics/vitepress-carbon/commit/b6453eb))
- Update README.md ([dbc2f63](https://github.com/brenoepics/vitepress-carbon/commit/dbc2f63))
- Remove unused package detector ([66b7fd6](https://github.com/brenoepics/vitepress-carbon/commit/66b7fd6))
- Update template and readme links ([59d6986](https://github.com/brenoepics/vitepress-carbon/commit/59d6986))
- Lint and cleanup ([0bb1c8b](https://github.com/brenoepics/vitepress-carbon/commit/0bb1c8b))

### 🤖 CI

- Update `actions/upload-pages-artifact` version ([5bc48cf](https://github.com/brenoepics/vitepress-carbon/commit/5bc48cf))
- Fix demo build command ([922ab76](https://github.com/brenoepics/vitepress-carbon/commit/922ab76))
- Bump `actions/configure-pages` to v5 ([7d6ed72](https://github.com/brenoepics/vitepress-carbon/commit/7d6ed72))

### ❤️ Contributors

- Breno A. ([@brenoepics](http://github.com/brenoepics))
