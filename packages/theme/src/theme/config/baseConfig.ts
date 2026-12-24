import type { UserConfig } from 'vitepress'
import llmstxt from 'vitepress-plugin-llms'
import type { ThemeConfig } from '../config.js'

/**
 * This file is intended to be required from VitePress
 * consuming project's baseConfig file.
 *
 * It runs in Node.js.
 */

// for local-linked development
const deps = ['vitepress-carbon/components', '@vueuse/core']

export const baseConfig: UserConfig<ThemeConfig> = {
  scrollOffset: ['.vp-scroll-offset', 'header', '.VPLocalNav'],
  appearance: {
    initialValue: 'dark'
  },
  vite: {
    plugins: [llmstxt()],
    ssr: {
      noExternal: [...deps, /\.css$/, /\.vue$/, /^vitepress-carbon/]
    },
    optimizeDeps: {
      exclude: deps
    }
  },

  head: [],

  markdown: {
    theme: {
      light: 'github-light-high-contrast',
      dark: 'github-dark-high-contrast'
    },
    headers: {
      level: [2, 3]
    }
  },

  transformHead({ assets }) {
    const font = assets.find((file) => /Mona-Sans\.\w+\.woff2/.test(file))
    if (font) {
      return [
        [
          'link',
          {
            rel: 'preload',
            href: font,
            as: 'font',
            type: 'font/woff2',
            crossorigin: ''
          }
        ]
      ]
    }
  },

  shouldPreload(link) {
    // make algolia chunk prefetch instead of preload
    return !link.includes('Algolia')
  }
}

export type { ThemeConfig }
export default baseConfig
