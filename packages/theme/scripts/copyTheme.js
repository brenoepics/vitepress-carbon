import { copy } from 'fs-extra'
import { globSync } from 'tinyglobby'

const files = globSync(['src/**'], {
  ignore: ['**/*.ts', '**/tsconfig.json']
})

await Promise.all(
  files.map((file) => copy(file, file.replace(/^src\//, 'dist/')))
)
