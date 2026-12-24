import { onMounted, onScopeDispose, shallowRef, type Ref } from 'vue'

export interface NavFit {
  count: number
  translations: boolean
  appearance: boolean
  social: boolean
}

const expanded: NavFit = {
  count: Infinity,
  translations: true,
  appearance: true,
  social: true
}

// A single pass in priority order. Reserve room for the trigger only when
// everything cannot fit, then move the contiguous suffix into the flyout.
export function fitNavigation(
  available: number,
  trigger: number,
  items: number[],
  controls: Record<'translations' | 'appearance' | 'social', number>
): NavFit {
  const total =
    items.reduce((sum, width) => sum + width, 0) +
    controls.translations +
    controls.appearance +
    controls.social
  if (total <= available) return expanded

  let remaining = available - trigger
  const fit = { ...expanded }
  function keep(width: number) {
    remaining -= width
    return !width || remaining >= 0
  }
  fit.count = 0
  for (const width of items) {
    if (!keep(width)) break
    fit.count++
  }
  fit.translations = keep(controls.translations)
  fit.appearance = keep(controls.appearance)
  fit.social = keep(controls.social)
  return fit
}

export function useNavOverflow(row: Readonly<Ref<HTMLElement | null>>) {
  const fit = shallowRef(expanded)

  onMounted(() => {
    const root = row.value
    if (!root || typeof ResizeObserver === 'undefined') return

    const dispose = observeNavigation(root, (next) => {
      const current = fit.value
      if (
        next.count !== current.count ||
        next.appearance !== current.appearance ||
        next.social !== current.social ||
        next.translations !== current.translations
      )
        fit.value = next
    })
    onScopeDispose(dispose)
  })
  return fit
}

function observeNavigation(root: HTMLElement, update: (value: NavFit) => void) {
  let frame = 0
  const resize = new ResizeObserver(schedule)
  const structure = new MutationObserver((mutations) => {
    // Ignore updates inside dropdowns. Only the row and its list of menu
    // items change which elements need observing.
    if (
      mutations.some(
        ({ target }) =>
          target === root ||
          (target instanceof Element &&
            target.matches('.VPNavBarMenu .nav-items'))
      )
    ) {
      observe()
    }
  })

  function observe() {
    resize.disconnect()
    resize.observe(root)
    root
      .querySelectorAll(':scope > *, :scope > .VPNavBarMenu .nav-entry')
      .forEach((el) => resize.observe(el))
    schedule()
  }

  function schedule() {
    if (frame) return
    frame = requestAnimationFrame(() => {
      frame = 0
      update(measure(root))
    })
  }

  observe()
  structure.observe(root, { childList: true, subtree: true })
  return () => {
    cancelAnimationFrame(frame)
    resize.disconnect()
    structure.disconnect()
  }
}

function measure(row: HTMLElement) {
  const hamburger = row.querySelector<HTMLElement>(':scope > .hamburger')
  if (!hamburger || hamburger.offsetWidth) return expanded
  const gap = parseFloat(getComputedStyle(row).columnGap) || 0
  const trigger = (parseFloat(getComputedStyle(hamburger).width) || 0) + gap
  const controls = { translations: 0, appearance: 0, social: 0 }
  const items: number[] = []
  let available = row.clientWidth + gap

  for (const el of row.children) {
    if (el.classList.contains('extra')) continue
    if (el.classList.contains('VPNavBarMenu')) {
      const list = el.querySelector('.nav-items')
      if (!list) continue
      const itemGap = parseFloat(getComputedStyle(list).columnGap) || 0
      for (const item of list.children) {
        items.push(
          item.getBoundingClientRect().width + (items.length ? itemGap : gap)
        )
      }
      continue
    }

    const style = getComputedStyle(el)
    if (style.display === 'none') continue
    // Search is elastic. Reading its current width as a fixed cost would
    // prevent menu items from returning when the viewport grows.
    const width = el.classList.contains('VPNavBarSearch')
      ? parseFloat(style.flexBasis) || parseFloat(style.minWidth) || 0
      : el.getBoundingClientRect().width +
        (parseFloat(style.marginInlineStart) || 0)
    const cost = width + gap + (parseFloat(style.marginInlineEnd) || 0)
    if (el.classList.contains('translations')) controls.translations = cost
    else if (el.classList.contains('appearance')) controls.appearance = cost
    else if (el.classList.contains('social-links')) controls.social = cost
    else available -= cost
  }

  return fitNavigation(available, trigger, items, controls)
}
