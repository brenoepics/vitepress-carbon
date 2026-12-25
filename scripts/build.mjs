import { spawnSync } from 'node:child_process'

const verbose =
  process.argv.includes('--verbose') || process.env.CARBON_BUILD_VERBOSE === '1'
const stages = [
  ['Theme', 'vitepress-carbon', 'build'],
  ['CLI', 'vpcar', 'build'],
  ['Docs', 'vitepress-carbon-demo', 'demo-build'],
  ['Storybook', 'vitepress-carbon-storybook', 'storybook-build']
]

const start = performance.now()
for (const [index, [label, pkg, script]] of stages.entries()) {
  console.log(`[${index + 1}/${stages.length}] ${label}`)
  const args = ['--fail-if-no-match', '--filter', pkg, 'run', script]
  if (!verbose) {
    args.unshift('--silent')
    if (script === 'storybook-build') args.push('--loglevel', 'warn')
  }
  // Keep both streams live, including diagnostics from a failing compiler.
  const { error, status, signal } = spawnSync('pnpm', args, {
    env: { ...process.env, CARBON_BUILD_VERBOSE: verbose ? '1' : '0' },
    stdio: 'inherit',
    shell: process.platform === 'win32'
  })
  if (error) throw error
  if (status !== 0) {
    console.error(`${label} build failed (${signal ?? 'exit ' + status}).`)
    process.exit(status ?? 1)
  }
}
console.log(
  `Build completed in ${((performance.now() - start) / 1000).toFixed(1)}s.`
)
