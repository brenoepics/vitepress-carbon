import { useMediaQuery } from '@vueuse/core'
import type { CarbonTheme } from '../CarbonTheme.js'
import { computed, onMounted, onUnmounted, ref, watch, type Ref } from 'vue'
import type { Header } from 'vitepress'
import { throttleAndDebounce } from '../support/utils.js'

export type MenuItem = Omit<Header, 'slug' | 'children'> & {
  element?: HTMLHeadingElement
  children?: MenuItem[]
}

export function resolveTitle(theme: CarbonTheme.Config) {
  return (
    (typeof theme.outline === 'object' &&
      !Array.isArray(theme.outline) &&
      theme.outline.label) ||
    theme.outlineTitle ||
    'On this page'
  )
}

export function getHeaders(range: CarbonTheme.Config['outline']) {
  if (range === false) return []
  const headers: {
    level: number
    link: string
    title: string
    element: HTMLHeadingElement
  }[] = Array.from(
    document.querySelectorAll('.VPDoc .vp-doc :where(h1,h2,h3,h4,h5,h6)')
  )
    .filter((el) => el.id && el.hasChildNodes())
    .map((el) => {
      const level = Number(el.tagName[1])
      return {
        element: el as HTMLHeadingElement,
        title: serializeHeader(el),
        link: '#' + el.id,
        level
      }
    })

  return resolveHeaders(headers, range)
}

function serializeHeader(h: Element): string {
  let ret = ''
  for (const node of Array.from(h.childNodes)) {
    if (node.nodeType === 1) {
      if (
        (node as Element).matches(
          '.VPBadge, .header-anchor, .footnote-ref, .ignore-header'
        )
      ) {
        continue
      }
      ret += node.textContent
    } else if (node.nodeType === 3) {
      ret += node.textContent
    }
  }
  return ret.trim()
}

export function resolveHeaders(
  headers: MenuItem[],
  range?: CarbonTheme.Config['outline']
): MenuItem[] {
  if (range === false) {
    return []
  }

  const levelsRange =
    (typeof range === 'object' && !Array.isArray(range)
      ? range.level
      : range) ?? 2

  const [min, max] =
    levelsRange === 'deep'
      ? [2, 6]
      : typeof levelsRange === 'number'
        ? [levelsRange, levelsRange]
        : levelsRange
  const roots: MenuItem[] = []
  const parents: MenuItem[] = []
  let ignoredLevel = 0
  for (const header of headers) {
    const { level, element } = header
    if (ignoredLevel && level > ignoredLevel) continue
    ignoredLevel = element?.classList.contains('ignore-header') ? level : 0
    if (ignoredLevel || level < min || level > max) continue

    while (parents.length && parents[parents.length - 1].level >= level)
      parents.pop()
    const parent = parents.at(-1)
    const item: MenuItem = { level, link: header.link, title: header.title }
    if (element) item.element = element
    if (parent) (parent.children ??= []).push(item)
    else roots.push(item)
    parents.push(item)
  }
  return roots
}

function flattenHeaders(headers: MenuItem[]): MenuItem[] {
  return headers.flatMap((header) => [
    header,
    ...flattenHeaders(header.children ?? [])
  ])
}

// Use the built page metadata before hydration.
export function initialHeaders(
  headers: Header[],
  range: CarbonTheme.Config['outline']
) {
  return range === false ? [] : resolveHeaders(flattenHeaders(headers), range)
}

// Headings follow document order. Skip hidden sections (e.g. closed details)
// and only measure the headings needed to locate the current section.
function currentHeading(headings: MenuItem[], bottom: boolean) {
  let first = 0
  let last = headings.length - 1
  let active
  let fallbackOffset
  while (first <= last) {
    const middle = bottom ? last : Math.floor((first + last) / 2)
    let index = middle
    while (index >= first && !headings[index].element?.offsetParent) index--
    if (index < first) {
      first = middle + 1
      continue
    }
    const { element, link } = headings[index]
    if (bottom) return link

    // VitePress 2 uses CSS scroll margins. VitePress 1 defaults to the
    // fixed navigation height with 24px of padding.
    const offset =
      parseFloat(getComputedStyle(element!).scrollMarginTop) ||
      (fallbackOffset ??=
        (document.querySelector('.VPNav')?.getBoundingClientRect().bottom ??
          0) + 24)
    if (element!.getBoundingClientRect().top <= offset + 4) {
      active = link
      first = middle + 1
    } else {
      last = index - 1
    }
  }
  return active
}

export function useActiveAnchor(
  container: Ref<HTMLElement | undefined>,
  headers: Ref<MenuItem[]>
) {
  const isAsideEnabled = useMediaQuery('(min-width: 1280px)')
  const activeLink = ref<string>()
  const headings = computed(() => flattenHeaders(headers.value))

  function setActiveLink() {
    if (!isAsideEnabled.value || !container.value || window.scrollY < 1) {
      activeLink.value = undefined
      return
    }

    const bottom =
      window.scrollY + window.innerHeight >=
      document.documentElement.scrollHeight - 1
    activeLink.value = currentHeading(headings.value, bottom)
  }

  // Scroll only the outline, never the article or the window.
  watch(
    activeLink,
    () => {
      const link = container.value?.querySelector('.vp-outline-li.active')
      const rail = link?.closest('.aside')
      if (!link || !rail || !link.getClientRects().length) return
      const bounds = rail.getBoundingClientRect()
      const item = link.getBoundingClientRect()
      if (item.top < bounds.top) rail.scrollTop += item.top - bounds.top
      else if (item.bottom > bounds.bottom)
        rail.scrollTop += item.bottom - bounds.bottom
    },
    { flush: 'post' }
  )

  const onScroll = throttleAndDebounce(setActiveLink, 100)
  watch([headings, isAsideEnabled], setActiveLink, { flush: 'post' })
  onMounted(() => {
    window.addEventListener('scroll', onScroll)
    window.addEventListener('resize', onScroll)
  })
  onUnmounted(() => {
    window.removeEventListener('scroll', onScroll)
    window.removeEventListener('resize', onScroll)
  })

  return activeLink
}
