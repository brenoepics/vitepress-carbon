import { computed } from 'vue'
import { normalize } from '../../shared.js'
import { getFlatSideBarLinks, type SidebarLink } from '../support/sidebar.js'
import { useData } from './data.js'
import { useLayout } from './layout.js'

export function usePrevNext() {
  const { page, theme, frontmatter } = useData()
  const { sidebar } = useLayout()
  const candidates = computed(() => {
    // Several sidebar anchors may point to the same document. Keep the first
    // destination and index pages once per sidebar, including nested groups.
    const positions = new Map<string, number>()
    const links: SidebarLink[] = []
    for (const link of getFlatSideBarLinks(sidebar.value)) {
      const path = normalize(link.link)
      if (positions.has(path)) continue
      positions.set(path, links.length)
      links.push(link)
    }
    return { links, positions }
  })

  return computed(() => {
    const { links, positions } = candidates.value
    const index = positions.get(normalize('/' + page.value.relativePath))
    return {
      prev: resolveLink(
        frontmatter.value.prev,
        theme.value.docFooter?.prev,
        index === undefined ? undefined : links[index - 1]
      ),
      next: resolveLink(
        frontmatter.value.next,
        theme.value.docFooter?.next,
        index === undefined ? undefined : links[index + 1]
      )
    }
  })
}

function resolveLink(
  override: boolean | string | Partial<SidebarLink> | undefined,
  label: string | boolean | undefined,
  candidate?: SidebarLink
) {
  if (override === false || (label === false && !override)) return
  const item = typeof override === 'object' ? override : undefined
  return {
    text:
      (typeof override === 'string' ? override : item?.text) ??
      candidate?.docFooterText ??
      candidate?.text,
    link: item?.link ?? candidate?.link,
    target: item?.target ?? candidate?.target,
    rel: item?.rel ?? candidate?.rel
  }
}
