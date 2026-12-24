// Exercise the same files a registry consumer receives, outside the workspace.
// Run with pnpm test:compat. The first run downloads the fixture dependencies.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const stage = await mkdtemp(join(tmpdir(), 'carbon-vitepress-'))

async function verify(version) {
  const next = version.startsWith('2.')
  const dir = join(stage, version)
  const file = (path, data) =>
    writeFile(
      join(dir, path),
      typeof data === 'string' ? data : JSON.stringify(data)
    )
  const run = (...args) =>
    execFileSync(process.execPath, [process.env.npm_execpath, ...args], {
      cwd: dir,
      stdio: 'inherit'
    })

  await mkdir(join(dir, 'docs/.vitepress/theme'), { recursive: true })
  // VitePress 1 bundles a self-referential markdown-it-anchor Token type.
  // Only this exact release needs the declaration fix. No JS is patched.
  if (!next)
    await cp(join(root, 'patches'), join(dir, 'patches'), { recursive: true })
  await file('package.json', {
    name: 'carbon-consumer',
    private: true,
    type: 'module',
    packageManager: 'pnpm@9.9.0',
    devDependencies: {
      vitepress: version,
      'vitepress-carbon': 'file:../theme',
      typescript: '5.9.3',
      'vue-tsc': '3.3.11',
      vue: '3.5.43',
      '@types/node': '^24',
      '@types/web-bluetooth': '0.0.22',
      '@types/react': '^18.3.20',
      preact: '^10.29.0',
      'search-insights': '^2.17.3',
      ...(next && { 'temporal-spec': '1.0.1' })
    },
    ...(!next && {
      pnpm: {
        patchedDependencies: {
          'vitepress@1.6.4': 'patches/vitepress@1.6.4.patch'
        }
      }
    })
  })
  await file('tsconfig.json', {
    compilerOptions: {
      target: 'ES2022',
      module: 'ESNext',
      moduleResolution: 'bundler',
      strict: true,
      skipLibCheck: false,
      lib: ['ESNext', 'DOM', 'DOM.Iterable'],
      types: [
        'node',
        'web-bluetooth',
        ...(next ? ['temporal-spec/global'] : [])
      ],
      noEmit: true
    },
    include: [
      'docs/.vitepress/config.mts',
      'docs/.vitepress/theme/index.ts',
      'consumer.vue',
      ...(next ? ['public-api.ts'] : [])
    ]
  })
  if (next) {
    // Derive the contract from the installed upstream version. A missing
    // component, config key or layout property is a type error in the fixture.
    await file(
      'public-api.ts',
      `import type { DefaultTheme as Upstream } from 'vitepress'
import type { DefaultTheme as Carbon, ThemeConfig } from 'vitepress-carbon'
type Missing<T, U> = Exclude<keyof T, keyof U>
type Nothing<T extends never> = T
type Theme = typeof import('vitepress/theme')
type Exports = typeof import('vitepress-carbon')
type SystemExports = typeof import('vitepress-carbon/without-fonts')
export type Contract = Nothing<
  Missing<Theme, Exports> | Missing<Theme, SystemExports>
  | Missing<Upstream.Config, ThemeConfig>
  | Missing<Upstream.Config, Carbon.Config>
  | Missing<Upstream.Layout, Carbon.Layout>
  | Missing<Upstream.TeamMember, Carbon.TeamMember>
  | Missing<Upstream.LocalSearchOptions, Carbon.LocalSearchOptions>
  | Missing<Upstream.AlgoliaSearchOptions, Carbon.AlgoliaSearchOptions>
>`
    )
  }
  await file(
    'consumer.vue',
    `<script setup lang="ts">
import { h } from 'vue'
import { VPCarbon, type CarbonTheme, useLayout } from 'vitepress-carbon'
import { VPButton } from 'vitepress-carbon/components'
import SystemTheme from 'vitepress-carbon/without-fonts'
const layout: CarbonTheme.Layout = useLayout()
const wrapped = () => h(VPCarbon.Layout)
const system = () => h(SystemTheme.Layout)
</script>
<template><VPButton href="/">Guide</VPButton></template>`
  )
  await file(
    'docs/.vitepress/theme/index.ts',
    next
      ? "export { default } from 'vitepress-carbon'"
      : "export { VPCarbon as default } from 'vitepress-carbon'"
  )
  await file(
    'docs/.vitepress/config.mts',
    `import { defineConfigWithTheme } from 'vitepress'
import baseConfig, { type ThemeConfig } from 'vitepress-carbon/config'
export default defineConfigWithTheme<ThemeConfig>({
  extends: baseConfig, base: '/handbook/', title: 'Handbook', cleanUrls: true,
  ${next ? "markdown: { footnote: true, tasklist: true, codeCopyButton: { copiedText: 'Done' } }," : ''}
  themeConfig: {
    nav: [{ text: 'Guide', link: page => page.relativePath === 'index.md' ? '/guide' : '/' }],
    sidebar: [{ text: 'Start', items: [{ text: 'Guide', link: '/guide' }] }],
    search: { provider: 'local', options: { detailedView: 'auto' } }
  }
})`
  )
  await file('docs/index.md', '# Handbook\n\n[Guide](./guide.md)\n')
  await file(
    'docs/guide.md',
    [
      '# Guide',
      '',
      '## Example',
      '',
      '~~~js',
      'export const example = true',
      '~~~',
      '',
      ...(next
        ? [
            '<Badge type="note">Preview</Badge>',
            '',
            '- [x] Installed',
            '',
            'More[^1]',
            '',
            '[^1]: Notes'
          ]
        : [])
    ].join('\n')
  )
  run('install', '--ignore-scripts', '--prefer-offline', '--ignore-workspace')
  if (next) {
    const slots = async (path) => {
      const layout = await readFile(join(dir, 'node_modules', path), 'utf8')
      return new Set(
        Array.from(
          layout.matchAll(/<slot\s+name="([^"]+)"/g),
          ([, name]) => name
        )
      )
    }
    const upstream = await slots(
      'vitepress/dist/client/theme-default/Layout.vue'
    )
    const carbon = await slots('vitepress-carbon/dist/theme/Layout.vue')
    assert.equal(upstream.size, 34, 'Review the upstream layout contract')
    for (const name of upstream)
      assert.ok(carbon.has(name), `Missing slot ${name}`)
  }
  run('exec', 'vue-tsc', '--noEmit')
  run('exec', 'vitepress', 'build', 'docs')
  const html = await readFile(
    join(dir, 'docs/.vitepress/dist/guide.html'),
    'utf8'
  )
  for (const token of [
    'VPDoc',
    '/handbook/guide',
    'shiki',
    ...(next
      ? [
          'VPBadge note',
          'task-list-item-checkbox',
          'footnotes',
          'data-copied="Done"'
        ]
      : [])
  ])
    assert.ok(html.includes(token), `${version} is missing ${token}`)
  console.log(
    `VitePress ${version} passed strict consumer checks and rendered the guide.`
  )
}

try {
  for (const path of ['package.json', 'dist'])
    await cp(join(root, 'packages/theme', path), join(stage, 'theme', path), {
      recursive: true
    })
  for (const version of ['1.6.4', '2.0.0-alpha.21']) await verify(version)
} finally {
  await rm(stage, { recursive: true, force: true })
}
