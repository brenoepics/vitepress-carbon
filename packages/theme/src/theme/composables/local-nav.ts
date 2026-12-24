import { onContentUpdated } from 'vitepress'
import type { CarbonTheme } from '../CarbonTheme.js'
import { computed, shallowRef } from 'vue'
import { getHeaders, initialHeaders, type MenuItem } from './outline.js'
import { useData } from './data.js'

export function useLocalNav(): CarbonTheme.DocLocalNav {
  const { theme, frontmatter, page } = useData()

  const headers = shallowRef<MenuItem[]>(
    initialHeaders(
      page.value.headers ?? [],
      frontmatter.value.outline ?? theme.value.outline
    )
  )

  const hasLocalNav = computed(() => {
    return headers.value.length > 0
  })

  onContentUpdated(() => {
    headers.value = getHeaders(frontmatter.value.outline ?? theme.value.outline)
  })

  return {
    headers,
    hasLocalNav
  }
}
