import { parseJson } from './http.js'
import type { Repository } from './repository.js'

const pages = [
  { key: 'overview', title: 'Overview', file: 'index' },
  { key: 'gettingStarted', title: 'Getting started', file: 'getting-started' },
  { key: 'reference', title: 'Reference', file: 'reference' }
] as const

const invalid =
  'The model returned an incomplete draft. Try again or choose another model.'

// Markdown is executable input to VitePress. Keep titles, files and templates
// under our control. Render model text literally, including Vue expressions,
// include directives, HTML, fences, links and code with embedded blank lines.
function literal(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('{', '&#123;')
    .replaceAll('}', '&#125;')
    .replace(/\r\n?|\n/g, '&#10;')
}

// Keep ordinary prose and code editable as Markdown. Fall back to a literal
// HTML block for anything that could introduce a directive or escape a fence.
function paragraph(value: string) {
  const line = value.trim().replace(/\s+/g, ' ')
  return /^[\p{L}\p{N}][\p{L}\p{N} @.,_!?:;+=/'"’()–—-]*$/u.test(line)
    ? line
    : `<p v-pre>${literal(line)}</p>`
}

function section(value: unknown) {
  if (!value || typeof value !== 'object') throw new Error(invalid)
  const { heading, text, code } = value as Record<string, unknown>
  if (
    typeof heading !== 'string' ||
    !heading.trim() ||
    heading.length > 120 ||
    typeof text !== 'string' ||
    !text.trim() ||
    text.length > 6000 ||
    (code != null && (typeof code !== 'string' || code.length > 6000))
  )
    throw new Error(invalid)

  const title = heading.replace(/[^\p{L}\p{N}()+-]+/gu, ' ').trim()
  if (!title) throw new Error(invalid)
  const parts = [
    `## ${title}`,
    ...text
      .trim()
      .split(/\r?\n\s*\r?\n/)
      .map(paragraph)
  ]
  if (typeof code === 'string' && code.trim()) {
    parts.push(
      /<|```/.test(code)
        ? `<div class="language-text"><pre v-pre><code>${literal(code)}</code></pre></div>`
        : ['```text', code, '```'].join('\n')
    )
  }
  return parts.join('\n\n')
}

export function createProject(
  repo: Repository,
  draft: unknown
): Record<string, string> {
  if (typeof draft !== 'string' || draft.length > 100_000 || !draft.trim()) {
    throw new Error(invalid)
  }
  const source = draft
    .trim()
    .replace(/^```(?:json)?/i, '')
    .replace(/```$/, '')
  const content = parseJson<Record<string, unknown>>(source, 'The model')
  const files: Record<string, string> = {}

  for (const page of pages) {
    const sections = content?.[page.key]
    if (!Array.isArray(sections) || !sections.length || sections.length > 6) {
      throw new Error(invalid)
    }
    files[`docs/${page.file}.md`] = [
      `# ${page.title}`,
      ...sections.map(section),
      `[View source on GitHub](${repo.url})\n`
    ].join('\n\n')
  }

  const links = pages.map(({ title, file }) => ({
    text: title,
    link: file === 'index' ? '/' : `/${file}`
  }))
  const config = {
    title: repo.name,
    markdown: { linkify: false },
    themeConfig: {
      nav: links,
      sidebar: [{ text: 'Documentation', items: links }],
      search: { provider: 'local' },
      socialLinks: [{ icon: 'github', link: repo.url }]
    }
  }
  files['docs/public/favicon.svg'] =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" style="color-scheme:light dark">
  <path fill="none" stroke="CanvasText" stroke-linejoin="round" d="M3 1h7l3 3v11H3zM10 1v4h3M5 8h6M5 11h5"/>
</svg>
`
  files['docs/.vitepress/config.mts'] =
    `import { defineConfigWithTheme, type UserConfig } from 'vitepress'
import baseConfig, { type ThemeConfig } from 'vitepress-carbon/config'
import llmstxt from 'vitepress-plugin-llms'

const site: UserConfig<ThemeConfig> = ${JSON.stringify(config, null, 2)}

export default defineConfigWithTheme<ThemeConfig>({
  ...site,
  head: [['link', { rel: 'icon', href: '/favicon.svg' }]],
  extends: {
    ...baseConfig,
    vite: {
      ...baseConfig.vite,
      // The homepage is also a document. Include it in Markdown downloads.
      plugins: [llmstxt({ excludeIndexPage: false, stripHTML: false })]
    }
  }
})
`
  files['docs/.vitepress/theme/index.ts'] =
    "export { VPCarbon as default } from 'vitepress-carbon'\n"
  // Standalone exports do not inherit Carbon's workspace overrides. VitePress
  // 1 requests Vite 5, whose security fixes are only available on newer lines.
  // npm reads overrides, pnpm 9 reads resolutions, and current pnpm uses YAML.
  const vite = '^6.4.6'
  const fixes = { 'vite@5': vite }
  files['pnpm-workspace.yaml'] = `packages:
  - '.'
overrides:
  'vitepress@1>vite': '${vite}'
`
  files['package.json'] =
    JSON.stringify(
      {
        private: true,
        type: 'module',
        engines: { node: '>=22.18.0' },
        scripts: {
          'docs:dev': 'vitepress dev docs',
          'docs:build': 'vitepress build docs',
          'docs:preview': 'vitepress preview docs'
        },
        devDependencies: {
          typescript: '^5.9.3',
          vitepress: '^1.6.4',
          // The browser generator can deploy before the new npm release.
          'vitepress-carbon': '^1.7.0 || ^2.0.0',
          'vitepress-plugin-llms': '^1.15.0',
          vue: '^3.5.43'
        },
        overrides: fixes,
        resolutions: fixes
      },
      null,
      2
    ) + '\n'
  files['.gitignore'] =
    'node_modules/\ndocs/.vitepress/cache/\ndocs/.vitepress/dist/\n.env*\n'
  return files
}
