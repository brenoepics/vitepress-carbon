import type { CarbonTheme } from '../CarbonTheme.js'
import { ensureStartingSlash } from './utils.js'
import { isActive, isExternal } from '../../shared.js'

export interface SidebarLink {
  text: string
  link: string
  docFooterText?: string
  rel?: string
  target?: string
}

type SidebarItem = CarbonTheme.SidebarItem

export function getSidebar(
  config: CarbonTheme.Sidebar | undefined,
  path: string
) {
  return resolveSidebar(getSidebarSource(config, path))
}

export function getSidebarSource(
  config: CarbonTheme.Sidebar | undefined,
  path: string
) {
  if (!config || Array.isArray(config)) return config
  const url = ensureStartingSlash(path)
  let match = ''
  let source
  for (const [key, value] of Object.entries(config)) {
    const prefix = ensureStartingSlash(key)
    if (prefix.length > match.length && url.startsWith(prefix)) {
      match = prefix
      source = value
    }
  }
  return source
}

export function resolveSidebar(
  source: ReturnType<typeof getSidebarSource>
): SidebarItem[] {
  if (!source) return []
  return Array.isArray(source)
    ? addBase(source)
    : addBase(source.items, source.base)
}

/**
 * Get or generate sidebar group from the given sidebar items.
 */
export function getSidebarGroups(sidebar: SidebarItem[]): SidebarItem[] {
  const groups: SidebarItem[] = []

  let looseItems: SidebarItem[] | undefined

  for (const item of sidebar) {
    if (item.items) {
      groups.push(item)
      looseItems = undefined
      continue
    }

    if (!looseItems) {
      looseItems = []
      groups.push({ items: looseItems })
    }

    looseItems.push(item)
  }

  return groups
}

export function getFlatSideBarLinks(sidebar: SidebarItem[]): SidebarLink[] {
  const links: SidebarLink[] = []

  function recursivelyExtractLinks(items: SidebarItem[]) {
    for (const item of items) {
      if (item.text && item.link) {
        links.push({
          text: item.text,
          link: item.link,
          docFooterText: item.docFooterText,
          rel: item.rel,
          target: item.target
        })
      }

      if (item.items) {
        recursivelyExtractLinks(item.items)
      }
    }
  }

  recursivelyExtractLinks(sidebar)

  return links
}

// The browser percent-encodes IDs. Text fragments do not identify a
// different heading, and a literal percent sign can occur in custom IDs.
function headingHash(hash: string) {
  const anchor = hash.split(':~:', 1)[0]
  try {
    return decodeURIComponent(anchor)
  } catch {
    return anchor
  }
}

export function isSidebarLinkActive(
  path: string,
  link?: string,
  hash?: string
) {
  if (!link) return false
  const index = link.indexOf('#')
  if (index < 0) return isActive(path, link)
  return (
    (hash === undefined ||
      headingHash(link.slice(index)) === headingHash(hash)) &&
    isActive(path, link.slice(0, index))
  )
}

export function hasActiveLink(
  path: string,
  items: SidebarItem | SidebarItem[],
  hash?: string
): boolean {
  if (Array.isArray(items)) {
    return items.some((item) => hasActiveLink(path, item, hash))
  }
  return (
    isSidebarLinkActive(path, items.link, hash) ||
    (!!items.items && hasActiveLink(path, items.items, hash))
  )
}

function addBase(items: SidebarItem[], _base?: string): SidebarItem[] {
  return items.map((_item) => {
    const item = { ..._item }
    const base = item.base ?? _base
    if (base && item.link && !isExternal(item.link)) {
      item.link =
        base + (base.endsWith('/') ? item.link.replace(/^\//, '') : item.link)
    }
    if (item.items) item.items = addBase(item.items, base)
    return item
  })
}
