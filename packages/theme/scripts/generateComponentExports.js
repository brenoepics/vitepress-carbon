import { access, readdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const runtime = 'dist/theme/components'
const types = 'dist/types/theme/components'
const files = (await readdir(runtime))
  .filter((file) => file.endsWith('.vue'))
  .sort()

// Resolve the public types against the declarations alone. Otherwise Vue
// language tools can recompile the raw SFCs with the consumer's Vite globals.
await Promise.all(files.map((file) => access(join(types, file + '.d.ts'))))
const exports = files
  .map((file) => `export { default as ${file.slice(0, -4)} } from './${file}'`)
  .join('\n')
await Promise.all([
  writeFile(join(runtime, 'index.js'), exports),
  writeFile(join(types, 'index.d.ts'), exports),
  writeFile(
    join(runtime, 'index.d.ts'),
    "export * from '../../types/theme/components/index.js'\n"
  )
])
