import { createProject } from './generation/project.js'
import {
  draftDocs,
  isModelId,
  providers,
  type Provider
} from './generation/provider.js'
import { parseRepository, readRepository } from './generation/repository.js'

export { isModelId, parseRepository, providers, type Provider }

export interface GenerateOptions {
  url: string
  provider: Provider
  apiKey: string
  model?: string
  signal?: AbortSignal
  onProgress?: (stage: 'reading' | 'generating') => void
}

export async function generateDocs({
  url,
  provider,
  apiKey,
  model,
  signal,
  onProgress
}: GenerateOptions): Promise<Record<string, string>> {
  const repo = parseRepository(url)
  if (!repo)
    throw new Error(
      'Enter a public repository URL like https://github.com/owner/name.'
    )
  if (!Object.hasOwn(providers, provider))
    throw new Error('Choose a supported provider.')
  const key = apiKey.trim()
  if (!key)
    throw new Error(`Set ${providers[provider].key} before generating docs.`)
  const modelId = model?.trim() || providers[provider].model
  if (!isModelId(modelId, provider)) throw new Error('Invalid model ID.')

  signal?.throwIfAborted()
  onProgress?.('reading')
  const { repository, context } = await readRepository(repo, signal)
  signal?.throwIfAborted()
  onProgress?.('generating')
  const draft = await draftDocs(
    provider,
    modelId,
    key,
    JSON.stringify(context),
    signal
  )
  signal?.throwIfAborted()
  const files = createProject(repository, draft)
  if (
    key.length >= 8 &&
    Object.values(files).some((source) => source.includes(key))
  ) {
    throw new Error(
      'The draft contained a credential. Discarded the generated files.'
    )
  }
  return files
}
