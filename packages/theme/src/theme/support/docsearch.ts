import type { CarbonTheme, DocSearchProps } from '../CarbonTheme.js'

type Filters = NonNullable<DocSearchProps['searchParameters']>['facetFilters']

// Keep OR groups intact while replacing any locale filters inherited from
// global settings. A locale's searchParameters replaces the complete object.
export function withLanguage(filters: Filters, lang: string) {
  const current = Array.isArray(filters) ? filters : filters ? [filters] : []
  const result: (string | string[])[] = []
  for (const item of current) {
    if (Array.isArray(item)) {
      const group = item.filter(
        (filter): filter is string =>
          typeof filter === 'string' && !filter.startsWith('lang:')
      )
      if (group.length) result.push(group)
    } else if (!item.startsWith('lang:')) result.push(item)
  }
  return [...result, `lang:${lang}`]
}

function mergeOptions(base: object, overrides: object): object {
  const entries = new Map(Object.entries(base))
  for (const [key, value] of Object.entries(overrides)) {
    const original = entries.get(key)
    if (value === undefined) continue
    if (
      key !== 'searchParameters' &&
      original &&
      typeof original === 'object' &&
      value &&
      typeof value === 'object' &&
      !Array.isArray(value)
    ) {
      entries.set(key, mergeOptions(original, value))
    } else entries.set(key, value)
  }
  return Object.fromEntries(entries)
}

export function resolveSearch(
  config: CarbonTheme.AlgoliaSearchOptions,
  locale: string,
  lang: string
) {
  const { locales, ...defaults } = config
  const settings: DocSearchProps = mergeOptions(
    defaults,
    locales?.[locale] ?? {}
  )
  const { askAi, mode, ...options } = settings
  const keyword =
    mode !== 'sidePanel' &&
    !!(options.appId && options.apiKey && options.indexName)
  const assistant = typeof askAi === 'string' ? { assistantId: askAi } : askAi
  const { sidePanel, ...assistantOptions } = assistant ?? {}
  const credentials = {
    appId: assistant?.appId ?? options.appId,
    apiKey: assistant?.apiKey ?? options.apiKey,
    indexName: assistant?.indexName ?? options.indexName
  }
  const wantsPanel =
    mode !== 'modal' &&
    (mode === 'sidePanel' || mode === 'hybrid' || !!sidePanel)
  const usePanel =
    wantsPanel &&
    !!assistant?.assistantId &&
    !!(credentials.appId && credentials.apiKey && credentials.indexName)
  const filters = options.searchParameters?.facetFilters
  const aiFilters = assistant?.searchParameters?.facetFilters
  const ai = assistant?.assistantId
    ? {
        ...assistantOptions,
        ...credentials,
        ...(!assistant.agentStudio && {
          searchParameters: {
            ...assistant.searchParameters,
            facetFilters: withLanguage(
              typeof aiFilters === 'string' || Array.isArray(aiFilters)
                ? aiFilters
                : filters,
              lang
            )
          }
        })
      }
    : undefined
  let warning: string | undefined
  if (mode === 'hybrid' && !keyword)
    warning =
      'Hybrid search requires appId, apiKey and indexName for keyword search.'
  else if (wantsPanel && !usePanel)
    warning =
      'The Ask AI panel requires assistantId, appId, apiKey and indexName.'
  else if (!keyword && !usePanel)
    warning = 'Algolia search requires appId, apiKey and indexName.'
  return {
    warning,
    keyword,
    panel: usePanel
      ? typeof sidePanel === 'object'
        ? sidePanel
        : {}
      : undefined,
    options: {
      ...options,
      searchParameters: {
        ...options.searchParameters,
        facetFilters: withLanguage(filters, lang)
      },
      askAi: ai
    }
  }
}
