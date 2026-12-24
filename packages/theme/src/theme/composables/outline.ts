import { getScrollOffset } from 'vitepress'
import type { CarbonTheme } from '../CarbonTheme.js'
import { computed, onMounted, onUnmounted, ref, watch, type Ref } from 'vue'
import type { Header } from 'vitepress'
import { throttleAndDebounce } from '../support/utils.js'
import { useAside } from './aside.js'

export type MenuItem = Omit<Header, 'slug' | 'children'> & {
  element?: HTMLHeadingElement
  children?: MenuItem[]
}

export function resolveTitle(theme: CarbonTheme.Config) {
  return (
    (typeof theme.outline === 'object' &&
      !Array.isArray(theme.outline) &&
      theme.outline.label) ||
    'On this page'
  )
}

export function getHeaders(range: CarbonTheme.Config['outline']) {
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
        (node as Element).classList.contains('VPBadge') ||
        (node as Element).classList.contains('header-anchor') ||
        (node as Element).classList.contains('ignore-header')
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

  let high: number, low: number
  if (levelsRange === 'deep') {
    ;[high, low] = [2, 6]
  } else {
    ;[high, low] =
      typeof levelsRange === 'number' ? [levelsRange, levelsRange] : levelsRange
  }

  headers = headers.filter((h) => h.level >= high && h.level <= low)
  const ret: MenuItem[] = []
  outer: for (let i = 0; i < headers.length; i++) {
    const cur = headers[i]
    if (i === 0) {
      ret.push(cur)
    } else {
      for (let j = i - 1; j >= 0; j--) {
        const prev = headers[j]
        if (prev.level < cur.level) {
          ;(prev.children ?? (prev.children = [])).push(cur)
          continue outer
        }
      }
      ret.push(cur)
    }
  }

  return ret
}

function flattenHeaders(headers: MenuItem[]): MenuItem[] {
  return headers.flatMap((header) => [
    header,
    ...flattenHeaders(header.children ?? [])
  ])
}

// Use the built page metadata before hydration. Recreate each entry so
// resolveHeaders can group it without mutating VitePress page data.
export function initialHeaders(
  headers: Header[],
  range: CarbonTheme.Config['outline']
) {
  const flat = flattenHeaders(headers).map(({ level, link, title }) => ({
    level,
    link,
    title
  }))
  return resolveHeaders(flat, range)
}

export function useActiveAnchor(
  container: Ref<HTMLElement | undefined>,
  headers: Ref<MenuItem[]>
) {
  const { isAsideEnabled } = useAside()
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
    const threshold = getScrollOffset() + 4
    activeLink.value = headings.value.findLast(
      ({ element }) =>
        element?.offsetParent &&
        (bottom || element.getBoundingClientRect().top <= threshold)
    )?.link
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
