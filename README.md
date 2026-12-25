# <a href='https://carbon.breno.tech'><img src='https://github.com/brenoepics/vitepress-carbon/blob/main/packages/demo/src/public/logo.svg' height='60' alt='C' aria-label='carbon.breno.tech' style="display: flex;align-items: center;"/>arbon</a>

VitePress Carbon is a minimalistic theme for VitePress, inspired by GitHub's monochromatic design. It offers a clean and
elegant documentation experience, ideal for projects seeking simplicity.

[![Open on npmx.dev](https://npmx.dev/api/registry/badge/size/vitepress-carbon)](https://npmx.dev/package/vitepress-carbon)
[![Open on npmx.dev](https://npmx.dev/api/registry/badge/downloads-month/vitepress-carbon)](https://npmx.dev/package/vitepress-carbon)
[![Open on npmx.dev](https://npmx.dev/api/registry/badge/deprecated/vitepress-carbon)](https://npmx.dev/package/vitepress-carbon)

## Demo

Check out the demo on [GitHub Pages](https://carbon.breno.tech) to see VitePress Carbon in action.

## Storybook

Every theme component, rendered in isolation, lives at
[carbon.breno.tech/storybook](https://carbon.breno.tech/storybook/) — including
an **Overflow** section that stress-tests components with oversized text. Run it
locally with `pnpm storybook`.

## Reading and navigation

Use `/`, `Ctrl+K` or `Cmd+K` to search a site with local search enabled. Use
the arrow keys to move through results, Enter to open a page, and Escape to
return to the page. The toolbar offers Markdown downloads and an edit link
when configured. On small screens, use **Menu** for the sidebar and **On this
page** for the section outline.

## Installation

The theme and CLI require Node.js 22.18.0 or newer. The demo uses VitePress
1.6.4. Carbon also supports the VitePress 2.0.0-alpha.21 prerelease.
Existing sites can keep `import { VPCarbon } from 'vitepress-carbon'`.
The default export registers `<Badge>` when available. For system fonts,
use `vitepress-carbon/without-fonts`. See the [configuration guide](packages/demo/src/guide/configuration.md)
for search, accessibility labels and layout options. The
[VitePress feature comparison](docs/vitepress-compatibility.md) covers the v2 APIs,
Carbon defaults and strict TypeScript setup.

To create a GitHub project with VitePress Carbon
theme, [click here](https://github.com/new?template_name=carbon-starter&template_owner=brenoepics).

Alternatively, you can use the [`vpcar`](https://github.com/brenoepics/vitepress-carbon/tree/main/packages/cli) CLI tool
to initialize a new VitePress Carbon project:

```sh
npx vpcar init my-project
```

## Generate docs from a repository

Use the [browser generator](https://carbon.breno.tech/generate) to download a Carbon
site, or set `OPENAI_API_KEY`, `ANTHROPIC_API_KEY` or `GEMINI_API_KEY` in your
terminal and run the CLI with the matching provider.

```sh
pnpm dlx vpcar generate https://github.com/brenoepics/vitepress-carbon --provider openai
cd vitepress-carbon-docs
pnpm install
pnpm docs:dev
```

The selected provider receives public repository details, including excerpts
of the README and a package manifest, and may charge for the request.
Review the generated pages before publishing. See [CLI options and data
limits](packages/cli/README.md#generate-docs-from-a-public-github-repository).

## Usage

To use this project, follow these docs:

- [VitePress Carbon Docs](https://carbon.breno.tech)
- [VitePress](https://vitepress.dev/)
- [Markdown](https://www.markdownguide.org/)

## Design system

Carbon has a documented design language — color roles, typography, spacing, shape,
and elevation, with light and dark values for every token. Read
[design.md](design.md) before changing any UI, and build with the `--vp-*` tokens
in [`packages/theme/src/theme/styles/vars.css`](packages/theme/src/theme/styles/vars.css)
rather than hardcoded values.

## Contribution Guide

Before contributing, read [AGENTS.md](AGENTS.md) — the setup, commands,
conventions, and workflow that apply to human and automated contributors alike.

We use `pnpm` as our package manager. To get started, run:

```sh
pnpm install
```

To start the development server, run:

```sh
pnpm run dev
```

Run `pnpm build` to build the theme, CLI, demo and Storybook in order. The
log shows each stage, the generated documentation summaries and the total
build time. Warnings and errors stay visible.

Use `pnpm build:verbose` for nested commands, per-page Markdown logs and the
Storybook asset table. Set `CARBON_BUILD_VERBOSE=1` to see those details when
running `pnpm demo-build` or `pnpm storybook-build` separately.

If you encounter any issues or have suggestions for improvements, feel free
to [open an issue](https://github.com/brenoepics/vitepress-carbon/issues)
or [submit a pull request](https://github.com/brenoepics/vitepress-carbon/pulls).
Your contributions and ⭐ are greatly appreciated!

## Releasing both packages

For a stable release with matching package versions, prepare the GitHub draft
with the bare version as its tag. Merge the version PR and wait for CI on
`main`. With `curl` and an authenticated GitHub CLI, check the release first.

```sh
sh scripts/release.sh 2.0.0
```

To publish the draft, repeat the command with `--publish`. The script pins
the release to the checked commit and watches the [Publish workflow](.github/workflows/release-publish.yml)
as it publishes the theme and CLI to npm with provenance.

## Packages

This monorepo contains the following packages:

- `theme`: The theme package for VitePress.
- `cli`: CLI tool for initializing and managing VitePress Carbon projects.
- `demo`: Demo project showcasing the VitePress Carbon theme.
- `storybook`: Component workbench, deployed alongside the demo at `/storybook/`.

## License

This project is licensed under the MIT License - see the [LICENSE](https://github.com/brenoepics/vitepress-carbon/blob/main/LICENSE) file for details.
