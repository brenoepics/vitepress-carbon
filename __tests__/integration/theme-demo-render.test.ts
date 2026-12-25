import { execFile } from 'node:child_process'
import { access, readFile, rm } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { beforeAll, describe, expect, test } from 'vite-plus/test'

const execFileAsync = promisify(execFile)

const workspaceRoot = fileURLToPath(new URL('../../', import.meta.url))
const themeDistDir = path.join(workspaceRoot, 'packages/theme/dist')
const demoDistDir = path.join(workspaceRoot, 'packages/demo/.vitepress/dist')

let demoOutput: string

async function runPnpm(args: string[]) {
  return execFileAsync('pnpm', args, {
    cwd: workspaceRoot,
    env: {
      ...process.env,
      CI: 'true',
      CARBON_BUILD_VERBOSE: '0'
    },
    maxBuffer: 10 * 1024 * 1024
  })
}

async function readBuiltFile(...segments: string[]) {
  return readFile(path.join(demoDistDir, ...segments), 'utf8')
}

beforeAll(async () => {
  await rm(themeDistDir, { recursive: true, force: true })
  await rm(demoDistDir, { recursive: true, force: true })

  await runPnpm(['--filter', 'vitepress-carbon', 'run', 'build'])
  await runPnpm(['run', 'typecheck'])
  const { stdout } = await runPnpm([
    '--filter',
    'vitepress-carbon-demo',
    'run',
    'demo-build'
  ])
  demoOutput = stdout
}, 600_000)

describe('theme and demo integration rendering', () => {
  test('builds the theme artifacts consumed by the demo', async () => {
    await expect(
      access(path.join(themeDistDir, 'index.js'))
    ).resolves.toBeUndefined()
    await expect(
      access(path.join(themeDistDir, 'theme/index.js'))
    ).resolves.toBeUndefined()
    await expect(
      access(path.join(themeDistDir, 'theme/config/baseConfig.js'))
    ).resolves.toBeUndefined()
  })

  test('ships declarations for each public entry and Vue components', async () => {
    const entries = [
      'index.d.ts',
      'without-fonts.d.ts',
      'theme/config/baseConfig.d.ts',
      'theme/components/index.d.ts',
      'theme/components/VPButton.vue.d.ts',
      'theme/Layout.vue.d.ts'
    ]
    for (const entry of entries) {
      await access(path.join(themeDistDir, 'types', entry))
    }
  })

  test('summarizes the generated docs without logging each page', async () => {
    for (const file of ['llms.txt', 'llms-full.txt']) {
      expect(demoOutput).toContain(file)
      expect(await readBuiltFile(file)).toContain('# VitePress Carbon')
    }
    expect(demoOutput).not.toContain('Processed guide/')
    expect(demoOutput).not.toContain('file collection cleared')
  })

  test('renders the demo home page with theme chrome and custom content', async () => {
    const html = await readBuiltFile('index.html')

    expect(html).toContain('<div id="app"><div class="Layout docs-home"')
    expect(html).toContain('Create Repository')
    expect(html).toContain('GitHub-style theme')
    expect(html).toContain('Browse documentation')
    expect(html).toContain('DocSearch-Button-Placeholder">Search docs')
    expect(html).toContain('Mona-Sans')
  })

  test('renders guide pages with markdown content, sidebar, and outline', async () => {
    const html = await readBuiltFile('guide', 'introduction.html')

    expect(html).toContain('Carbon is a VitePress theme for teams')
    expect(html).toContain('VPDocAside')
    expect(html).toContain('On this page')
    const installation = html
      .match(/<a [^>]*class="vp-outline-li"[^>]*>/g)
      ?.find((link) => link.includes('href="#installation"'))
    expect(installation).toContain('title="Installation"')
    expect(html).toContain('Getting Started')
    expect(html).toContain('create a repository from the Carbon template')
  })
})
