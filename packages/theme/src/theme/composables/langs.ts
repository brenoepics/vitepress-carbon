import { useRoute, type Route } from 'vitepress'
import { computed } from 'vue'
import { ensureStartingSlash } from '../support/utils.js'
import { useData } from './data.js'
import { hashRef } from './hash.js'

export function useLanguages({
  removeCurrent = true,
  correspondingLink = false
} = {}) {
  const data = useData()
  const { site, localeIndex, page, theme } = data
  // Version 1 exposes the pathname only.
  const route = useRoute() as Route & { query?: string; hash?: string }
  function localeHome(key: string) {
    return site.value.locales[key]?.link || (key === 'root' ? '/' : `/${key}/`)
  }

  const currentLang = computed(() => ({
    label: site.value.locales[localeIndex.value]?.label,
    link: localeHome(localeIndex.value)
  }))

  function localeHref(key: string) {
    const routing = theme.value.i18nRouting
    if (correspondingLink && typeof routing === 'function') {
      return routing(data, route, key)
    }

    let target = localeHome(key)
    if (correspondingLink && routing !== false) {
      const path = page.value.relativePath
        .slice(currentLang.value.link.length - 1)
        .replace(/(^|\/)index\.md$/, '$1')
        .replace(/\.md$/, site.value.cleanUrls ? '' : '.html')
      target = target.replace(/\/$/, '') + ensureStartingSlash(path)
    }

    return target + (route.query ?? '') + (route.hash ?? hashRef.value)
  }

  const localeLinks = computed(() =>
    Object.entries(site.value.locales).flatMap(([key, value]) =>
      removeCurrent && key === localeIndex.value
        ? []
        : {
            text: value.label,
            link: localeHref(key),
            lang: value.lang,
            dir: value.dir
          }
    )
  )

  return { localeLinks, currentLang }
}

export function localeAttributes(locale: { lang?: string; dir?: string }) {
  return {
    lang: locale.lang,
    hreflang: locale.lang,
    dir: locale.dir,
    rel: 'alternate',
    external: false,
    'data-allow-mismatch': 'attribute'
  }
}
