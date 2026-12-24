---
title: Generate docs
description: Draft a VitePress Carbon site from a public GitHub repository with OpenAI, Anthropic or Gemini.
---

<script setup>
import GenerateDocs from '../.vitepress/theme/components/GenerateDocs.vue'
</script>

# Generate docs

Turn a public GitHub repository into a Carbon site with an overview, a getting started guide and a reference page.

<GenerateDocs />

## Run the site

Extract the ZIP or open the directory created by the CLI. Review the draft in `docs/` and check every example against the repository before running or publishing it.

```sh
pnpm install
pnpm docs:dev
```

Use `pnpm docs:build` to build the static site in `docs/.vitepress/dist`.

Keep the exported `package.json` and `pnpm-workspace.yaml` together. They select a patched Vite release for VitePress 1. If you move the docs into an existing workspace, apply the same override at its root and run `pnpm audit` there.

## What gets sent

Carbon reads the repository description, up to 100 top-level names, the first 16 KiB of the README and up to 4 KiB of one supported package manifest. It sends those details to the provider you select. The provider may charge your account.

The generator uses public GitHub access. If GitHub rate-limits requests, wait before retrying. If your provider blocks browser requests, use the CLI with the same repository and model.

## Using the CLI

Use Node.js 22.18 or later and set the environment variable shown for your provider in the terminal. Run the command in a directory where you can create a new project. Use `--out my-docs` to pick a different output directory. Existing paths are preserved.
