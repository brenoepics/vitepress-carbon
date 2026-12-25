# vpcar

## 2.0.0

### Major Changes

- Drop Node.js 20 support. Upgrade to Node.js 22.18.0 or newer before building a site or running the CLI.

### Minor Changes

- f3c2261: Bump execa to ^10.2.1.
- afe79b9: Add `vpcar generate` to draft a Carbon documentation site from a public GitHub repository with OpenAI, Anthropic or Gemini.

### Patch Changes

- Generate GitHub Pages workflows with Node.js 24 and declare the Node.js minimum in generated projects. The CLI and browser generator now accept Carbon 2 as well as Carbon 1.7.

- 3ad2887: Declare the CLI entry point with Citty's command type and remove an unused build step.
- a9e2dde: Use a patched Vite version when installing standalone projects from the CLI or browser generator. Keep VitePress 1 and the existing docs scripts.

## 1.5.1

### Patch Changes

- 7f2295f: Refresh dependencies and patch transitive security advisories (`@xmldom/xmldom`, `js-yaml`, `brace-expansion`, `nanoid`, `svgo`).
