import { spawnSync } from 'node:child_process'
import { isAbsolute } from 'node:path'

// pnpm and Vite+ provide the exact package manager that started this build.
const pnpm = process.env.npm_execpath
if (!pnpm || !isAbsolute(pnpm))
  throw new Error('Run the build with pnpm build.')

const verbose =
  process.argv.includes('--verbose') || process.env.CARBON_BUILD_VERBOSE === '1'
const stages = [
  ['Theme', 'theme', 'build'],
  ['CLI', 'cli', 'build'],
  ['Docs', 'demo', 'demo-build'],
  ['Storybook', 'storybook', 'storybook-build']
]

const start = performance.now()
for (const [index, [label, dir, script]] of stages.entries()) {
  console.log(`[${index + 1}/${stages.length}] ${label}`)
  const args = ['--dir', `packages/${dir}`, 'run', script]
  if (!verbose) {
    args.unshift('--silent')
    if (dir === 'storybook') args.push('--loglevel', 'warn')
  }
  // Keep both streams live, including diagnostics from a failing compiler.
  const { error, status, signal } = spawnSync(
    process.execPath,
    [pnpm, ...args],
    {
      env: { ...process.env, CARBON_BUILD_VERBOSE: verbose ? '1' : '0' },
      stdio: 'inherit'
    }
  )
  if (error) throw error
  if (status !== 0) {
    console.error(`${label} build failed (${signal ?? 'exit ' + status}).`)
    process.exit(status ?? 1)
  }
}
console.log(
  `Build completed in ${((performance.now() - start) / 1000).toFixed(1)}s.`
)
