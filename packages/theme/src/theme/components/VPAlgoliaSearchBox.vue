<script setup lang="ts">
import type { DocSearchInstance, DocSearchProps } from '@docsearch/js'
import type { SidepanelInstance, SidepanelProps } from '@docsearch/sidepanel-js'
import { onKeyStroke } from '@vueuse/core'
import { useRouter } from 'vitepress'
import { computed, onBeforeUnmount, onMounted, watch } from 'vue'
import type { CarbonTheme } from '../CarbonTheme.js'
import { useData } from '../composables/data'
import { resolveSearch } from '../support/docsearch'
import VPNavBarSearchButton from './VPNavBarSearchButton.vue'

const props = defineProps<{ algolia: CarbonTheme.AlgoliaSearchOptions }>()
const emit = defineEmits<(e: 'open') => void>()
const router = useRouter()
const { site, localeIndex, lang } = useData()
type ResolvedSearch = ReturnType<typeof resolveSearch>
// VitePress can recreate an equivalent theme config when the route changes.
// Preserve the current assistant thread until its settings actually change.
const config = computed<ResolvedSearch>((previous) => {
  const next = resolveSearch(props.algolia, localeIndex.value, lang.value)
  return previous && JSON.stringify(previous) === JSON.stringify(next)
    ? previous
    : next
})
const shortcuts = computed(
  () => config.value.panel?.keyboardShortcuts?.['Ctrl/Cmd+I'] !== false
)
const askLabel = computed(
  () =>
    config.value.panel?.button?.translations?.buttonAriaLabel ??
    config.value.panel?.button?.translations?.buttonText ??
    'Ask AI'
)

type Target = 'search' | 'askAi'
type InitialMessage = Parameters<SidepanelInstance['open']>[0]
let modal: DocSearchInstance | undefined
let panel: SidepanelInstance | undefined
let returnFocus: HTMLElement | null = null
let generation = 0
let pending: { target: Target; message?: InitialMessage } | undefined
let loading = false
let active: Target | undefined

function cleanup() {
  generation++
  pending = undefined
  active = undefined
  loading = false
  modal?.destroy()
  panel?.destroy()
  modal = panel = undefined
  returnFocus = null
}

watch(config, cleanup)
watch(
  () => config.value.warning,
  (warning) => {
    if (warning) console.warn(`[vitepress-carbon] ${warning}`)
  },
  { immediate: true }
)
onBeforeUnmount(cleanup)

function restoreFocus(target: Target) {
  // The previous SDK can finish closing after the other one opened.
  if (pending || active !== target) return
  active = undefined
  returnFocus?.focus()
  returnFocus = null
}

function focusInput(target: Target) {
  requestAnimationFrame(() => {
    if (active !== target) return
    const selector =
      target === 'search' ? '#docsearch-input' : '#docsearch-sidepanel textarea'
    document.querySelector<HTMLElement>(selector)?.focus()
  })
}

function onReady() {
  // A provider can call onReady synchronously before returning its instance.
  queueMicrotask(() => {
    if (!pending) return
    if (pending.target === 'search' && modal?.isReady) {
      active = 'search'
      pending = undefined
      modal.open()
    } else if (pending.target === 'askAi' && panel?.isReady) {
      active = 'askAi'
      const { message } = pending
      pending = undefined
      panel.open(message)
    }
  })
}

async function open(target: Target, message?: InitialMessage) {
  const { options, panel: panelOptions } = config.value
  if (target === active && (target === 'search' ? modal : panel)?.isOpen) {
    focusInput(target)
    return
  }
  emit('open')
  pending = { target, message }
  if (!returnFocus && document.activeElement instanceof HTMLElement)
    returnFocus = document.activeElement
  if (target === 'search' && panel?.isOpen) panel.close()
  if (target === 'askAi' && modal?.isOpen) modal.close()
  if (loading) return
  const revision = generation
  loading = true
  try {
    if (target === 'search' && !modal) {
      const [{ default: docsearch }] = await Promise.all([
        import('@docsearch/js'),
        import('@docsearch/css/dist/style.css')
      ])
      if (revision !== generation) return
      modal = docsearch({
        ...options,
        container: '#vp-docsearch',
        keyboardShortcuts: { '/': false, 'Ctrl/Cmd+K': false },
        navigator: {
          navigate({ itemUrl }: { itemUrl: string }) {
            router.go(itemUrl)
          }
        },
        transformItems(items) {
          return items.map((item) => {
            const { pathname, search, hash } = new URL(
              item.url,
              location.origin
            )
            const path = site.value.cleanUrls
              ? pathname.replace(/\.html$/, '')
              : pathname
            return { ...item, url: path + search + hash }
          })
        },
        interceptAskAiEvent: panelOptions
          ? (initialMessage) => {
              void open('askAi', initialMessage)
              return true
            }
          : undefined,
        onReady,
        onOpen: () => focusInput('search'),
        onClose: () => {
          if (revision === generation) restoreFocus('search')
        }
      } as DocSearchProps)
    } else if (target === 'askAi' && !panel && panelOptions) {
      const [{ default: sidepanel }] = await Promise.all([
        import('@docsearch/sidepanel-js'),
        import('@docsearch/css/dist/sidepanel.css')
      ])
      if (revision !== generation) return
      panel = sidepanel({
        ...options.askAi,
        ...panelOptions,
        // Keep the SDK trigger inside the hidden host. Carbon's navbar
        // already supplies the translated button and keyboard shortcut.
        button: { ...panelOptions.button, variant: 'inline' },
        container: '#vp-docsearch-sidepanel',
        keyboardShortcuts: { 'Ctrl/Cmd+I': false },
        onReady,
        onOpen: () => focusInput('askAi'),
        onClose: () => {
          if (revision === generation) restoreFocus('askAi')
        }
      } as SidepanelProps)
    }
  } catch {
    if (revision === generation) {
      pending = undefined
      if (active) restoreFocus(active)
      else returnFocus = null
      console.warn('Could not load DocSearch. Please try again.')
    }
  } finally {
    if (revision === generation) {
      loading = false
      if (pending && pending.target !== target)
        void open(pending.target, pending.message)
      else onReady()
    }
  }
}

onMounted(() => {
  const appId = config.value.options.appId || config.value.options.askAi?.appId
  if (
    !appId ||
    !/^[a-z0-9]+$/i.test(appId) ||
    document.getElementById('VPAlgoliaPreconnect')
  )
    return
  const link = document.createElement('link')
  link.id = 'VPAlgoliaPreconnect'
  link.rel = 'preconnect'
  link.href = `https://${appId}-dsn.algolia.net`
  link.crossOrigin = ''
  document.head.append(link)
})

onKeyStroke(['k', 'K', 'i', 'I', '/'], (event) => {
  if (event.isComposing || event.defaultPrevented || event.altKey) return
  const modifier = event.metaKey || event.ctrlKey
  const key = event.key.toLowerCase()
  if (key === '/' && !modifier) {
    const target = event.target
    if (
      target instanceof HTMLElement &&
      (target.isContentEditable || target.matches('input, select, textarea'))
    )
      return
  } else if (!modifier || key === '/') return
  if (
    key === 'i'
      ? !config.value.panel || !shortcuts.value
      : !config.value.keyword
  )
    return
  event.preventDefault()
  void open(key === 'i' ? 'askAi' : 'search')
})
</script>

<template>
  <div id="docsearch" v-if="config.keyword">
    <VPNavBarSearchButton
      :text="config.options.translations?.button?.buttonText"
      :label="config.options.translations?.button?.buttonAriaLabel"
      @click="open('search')"
    />
  </div>
  <button
    v-if="config.panel"
    class="ask-ai"
    type="button"
    :title="askLabel"
    :aria-label="askLabel"
    :aria-keyshortcuts="shortcuts ? 'Control+i Meta+i' : undefined"
    @click="panel?.isOpen ? panel.close() : open('askAi')"
  >
    <svg
      viewBox="0 0 16 16"
      width="16"
      height="16"
      fill="currentColor"
      aria-hidden="true"
    >
      <path
        d="M6 2 7.7 7.1 13 9l-5.3 1.9L6 16l-1.8-5.1L0 9l4.2-1.9zM13 0l.8 2.2L16 3l-2.2.8L13 6l-.8-2.2L10 3l2.2-.8z"
      />
    </svg>
  </button>
  <div id="vp-docsearch" hidden />
  <div id="vp-docsearch-sidepanel" hidden />
</template>

<style>
/* Both SDKs define their palette on :root and render outside the navbar.
   Set these at the same level so derived colors follow appearance changes. */
:root:root {
  --docsearch-primary-color: var(--vp-c-brand-1);
  --docsearch-highlight-color: var(--vp-c-brand-1);
  --docsearch-focus-color: var(--vp-c-brand-1);
  --docsearch-soft-primary-color: var(--vp-c-brand-soft);
  --docsearch-background-color: var(--vp-c-bg);
  --docsearch-modal-background: var(--vp-c-bg-elv);
  --docsearch-container-background: var(--vp-backdrop-bg-color);
  --docsearch-footer-background: var(--vp-c-bg-alt);
  --docsearch-footer-shadow: none;
  --docsearch-modal-shadow: var(--vp-shadow-3);
  --docsearch-key-background: var(--vp-c-bg-soft-2);
  --docsearch-key-color: var(--vp-c-text-1);
  --docsearch-subtle-color: var(--vp-c-border);
  --docsearch-icon-color: var(--vp-c-text-2);
  --docsearch-logo-color: var(--vp-c-text-2);
  --docsearch-text-color: var(--vp-c-text-1);
  --docsearch-secondary-text-color: var(--vp-c-text-2);
  --docsearch-muted-color: var(--vp-c-text-2);
  --docsearch-searchbox-background: var(--vp-c-bg);
  --docsearch-searchbox-focus-background: var(--vp-c-bg);
  --docsearch-hit-color: var(--vp-c-text-1);
  --docsearch-hit-background: var(--vp-c-bg);
  --docsearch-hit-highlight-color: var(--vp-c-brand-soft);
  --docsearch-sidepanel-text-base: var(--vp-c-text-1);
  --docsearch-sidepanel-accent-muted: var(--vp-c-text-2);
}
</style>

<style scoped>
.ask-ai {
  display: grid;
  place-items: center;
  flex: none;
  width: var(--vp-nav-control-height);
  height: var(--vp-nav-control-height);
  border: 1px solid var(--vp-c-border);
  border-radius: var(--vp-nav-control-radius);
  color: var(--vp-c-nav-text);
}
.ask-ai:hover {
  background: var(--vp-c-nav-hover-bg);
}
</style>
