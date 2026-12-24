import {
  type MaybeRefOrGetter,
  type Ref,
  onMounted,
  onUnmounted,
  onUpdated,
  toValue
} from 'vue'
import { throttleAndDebounce } from '../support/utils'

export interface GridSetting {
  [size: string]: [number, number][]
}

export type GridSize = 'xmini' | 'mini' | 'small' | 'medium' | 'big'

export interface UseSponsorsGridOptions {
  el: Ref<HTMLElement | null>
  size?: MaybeRefOrGetter<GridSize>
}

/**
 * Defines grid configuration for each sponsor size in tuple.
 *
 * [Screen width in rem, Column size]
 *
 * It sets grid size on matching screen size. For example, `[48, 5]` will
 * set 5 columns when screen size is bigger or equal to 48rem.
 *
 * Column will set only when item size is bigger than the column size. For
 * example, even we define 5 columns, if we only have 1 sponsor yet, we would
 * like to show it in 1 column to make it stand out.
 */
const GridSettings: GridSetting = {
  xmini: [[0, 2]],
  mini: [],
  small: [
    [57.5, 6],
    [48, 5],
    [40, 4],
    [30, 3],
    [0, 2]
  ],
  medium: [
    [60, 5],
    [52, 4],
    [40, 3],
    [30, 2]
  ],
  big: [
    [52, 3],
    [40, 2]
  ]
}

export function useSponsorsGrid({
  el,
  size = 'medium'
}: UseSponsorsGridOptions) {
  const onResize = throttleAndDebounce(manage, 100)

  onMounted(() => {
    manage()
    window.addEventListener('resize', onResize)
  })

  onUpdated(manage)

  onUnmounted(() => {
    window.removeEventListener('resize', onResize)
  })

  function manage() {
    // A trailing resize can fire after the page has unmounted.
    if (el.value) adjustSlots(el.value, toValue(size))
  }
}

function adjustSlots(el: HTMLElement, size: GridSize) {
  const fillers = el.querySelectorAll('.vp-sponsor-grid-item.empty')
  const count = el.children.length - fillers.length
  const breakpoint = GridSettings[size].find(
    ([width]) => window.matchMedia(`(min-width: ${width}rem)`).matches
  )
  const columns = Math.max(1, Math.min(count, breakpoint?.[1] ?? 1))
  el.dataset.vpGrid = String(columns)

  // Balance only the last row. Never remove a sponsor when Vue updates the data.
  const needed = (columns - (count % columns)) % columns
  for (let i = needed; i < fillers.length; i++) fillers[i].remove()
  for (let i = fillers.length; i < needed; i++) {
    const slot = document.createElement(el.tagName === 'UL' ? 'li' : 'div')
    slot.classList.add('vp-sponsor-grid-item', 'empty')
    slot.setAttribute('aria-hidden', 'true')
    el.append(slot)
  }
}
