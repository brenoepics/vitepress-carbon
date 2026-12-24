import { lstatSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { defineCommand } from 'citty'
import { consola } from 'consola'
import {
  generateDocs,
  parseRepository,
  providers,
  type Provider
} from '../../../../shared/generate.js'

export default defineCommand({
  meta: {
    name: 'generate',
    description: 'Draft a Carbon site from a public GitHub repository using AI'
  },
  args: {
    repository: {
      type: 'positional',
      required: true,
      description: 'https://github.com/owner/name'
    },
    provider: {
      type: 'enum',
      options: Object.keys(providers) as Provider[],
      default: 'openai',
      description: 'AI provider. Use its API key environment variable.'
    },
    model: { type: 'string', description: 'Override the default model ID' },
    out: { type: 'string', description: 'New directory (default: <name>-docs)' }
  },
  async run({ args }) {
    const repo = parseRepository(args.repository)
    if (!repo)
      throw new Error(
        'Enter a public repository URL like https://github.com/owner/name.'
      )
    const dir = resolve(args.out ?? `${repo.name}-docs`)

    // Fail before making a billable request. lstat also detects broken symlinks.
    if (lstatSync(dir, { throwIfNoEntry: false })) {
      throw new Error(
        'Output path already exists. Choose a new directory with --out.'
      )
    }
    const files = await generateDocs({
      url: repo.url,
      provider: args.provider,
      apiKey: process.env[providers[args.provider].key] ?? '',
      model: args.model,
      onProgress(stage) {
        consola.info(
          stage === 'reading'
            ? `Reading ${repo.url}…`
            : `Sending public README, manifest and repository details to ${args.provider}…`
        )
      }
    })

    await mkdir(dirname(dir), { recursive: true })
    // Claim a new directory exclusively even if another process created it
    // between the preflight check and the provider response.
    await mkdir(dir)
    for (const [name, source] of Object.entries(files)) {
      const file = join(dir, name)
      await mkdir(dirname(file), { recursive: true })
      await writeFile(file, source, { flag: 'wx' })
    }
    consola.success(`Created a Carbon site in ${dir}`)
    consola.info(
      'Review the generated pages and examples. In the new directory run pnpm install, then pnpm docs:dev.'
    )
  }
})
