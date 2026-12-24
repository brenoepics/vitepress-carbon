import { useScrollLock } from '@vueuse/core'
import { inBrowser } from 'vitepress'
import { effectScope, ref, watch } from 'vue'

let count = 0
let release: (() => void) | undefined

// A drawer and search can overlap during a transition. Give the underlying
// VueUse lock its own scope so the first overlay to unmount can't unlock it.
function lock() {
  const scope = effectScope(true)
  const html = document.documentElement
  const previousGutter = html.style.scrollbarGutter
  const reserve =
    window.innerWidth > html.clientWidth &&
    !getComputedStyle(html).scrollbarGutter?.includes('stable')
  if (reserve) html.style.scrollbarGutter = 'stable'
  const overflow = document.body.style.overflow
  scope.run(() => {
    useScrollLock(document.body).value = true
  })
  return () => {
    scope.stop()
    document.body.style.overflow = overflow
    if (reserve) html.style.scrollbarGutter = previousGutter
  }
}

export function useBodyScrollLock() {
  const locked = ref(false)
  if (!inBrowser) return locked
  watch(
    locked,
    (active, _, onCleanup) => {
      if (!active) return
      if (++count === 1) release = lock()
      onCleanup(() => {
        if (--count > 0) return
        release?.()
        release = undefined
      })
    },
    { flush: 'sync' }
  )
  return locked
}
