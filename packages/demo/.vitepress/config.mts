import { defineConfigWithTheme } from 'vitepress'
import path from 'path'
import type { ThemeConfig } from 'vitepress-carbon'
import type { CarbonTheme } from 'vitepress-carbon/dist/theme/CarbonTheme.js'
import baseConfig from 'vitepress-carbon/dist/theme/config/baseConfig.js'
import { searchForWorkspaceRoot } from './theme/utils/SearchRoot.js'

const guideGroupItems = [
  { text: 'Introduction', link: '/guide/introduction' },
  { text: 'Getting Started', link: '/guide/getting-started' },
  { text: 'Configuration', link: '/guide/configuration' }
]

const themeGroupItems = [
  { text: 'Extending', link: '/guide/extending-theme' },
  { text: 'Custom Layouts', link: '/guide/custom-layouts' },
  { text: 'LLM Markdown Actions', link: '/guide/llm-markdown-actions' }
]

const componentGroupItems = [
  { text: 'Built-in Components', link: '/guide/components' },
  { text: 'Creating Components', link: '/guide/custom-components' },
  { text: 'Home', link: '/guide/home-component' }
]

const examplesItems = [
  { text: 'Markdown Examples', link: '/examples/markdown-examples' },
  { text: 'Math Equations', link: '/examples/math-equations' },
  { text: 'Runtime API Examples', link: '/examples/api-examples' }
]

const nav: CarbonTheme.NavItem[] = [
  {
    text: 'Guide',
    activeMatch: `^/guide/`,
    items: [
      { text: 'Guide', items: guideGroupItems },
      { text: 'Theme', items: themeGroupItems },
      { text: 'Components', items: componentGroupItems }
    ]
  },
  {
    text: 'Examples',
    activeMatch: `^/examples/`,
    items: examplesItems
  },
  { text: 'Generate docs', link: '/generate' }
]

const sidebar = [
  {
    text: 'Guide',
    items: [...guideGroupItems, { text: 'Generate docs', link: '/generate' }]
  },
  { text: 'Theme', items: themeGroupItems },
  { text: 'Components', items: componentGroupItems },
  { text: 'Examples', items: examplesItems }
]

export default defineConfigWithTheme<ThemeConfig>({
  extends: baseConfig,

  lang: 'en-US',
  title: 'VitePress Carbon',
  description:
    "Carbon embraces GitHub's monochromatic ethos, offering a theme for VitePress documentation that is sleek, modern, and effortlessly stylish.",
  srcDir: 'src',
  lastUpdated: true,
  cleanUrls: true,
  metaChunk: true,
  sitemap: {
    hostname: 'https://carbon.breno.tech',
    transformItems(items) {
      return items.filter((item) => !item.url.includes('migration'))
    }
  },
  themeConfig: {
    nav,
    sidebar,
    outline: [2, 3],

    logo: {
      src: '/logo.svg'
    },

    search: {
      provider: 'local'
    },

    editLink: {
      pattern:
        'https://github.com/brenoepics/vitepress-carbon/edit/main/packages/demo/src/:path',
      text: 'Edit this page on GitHub'
    },

    lastUpdated: {
      formatOptions: { dateStyle: 'short', timeStyle: 'short' }
    },

    socialLinks: [
      {
        // The component workbench, built by `pnpm storybook-build` and deployed
        // alongside this site by the Pages workflow.
        icon: 'storybook',
        link: '/storybook/',
        ariaLabel: 'Storybook — every Carbon component in isolation'
      },
      { icon: 'github', link: 'https://github.com/brenoepics/vitepress-carbon' }
    ],

    footer: {
      action: {
        text: 'Create Repository',
        link: 'https://github.com/new?template_name=carbon-starter&template_owner=brenoepics'
      },
      message:
        'Released under the <a href="https://github.com/brenoepics/vitepress-carbon/blob/main/LICENSE">MIT License</a>.',
      copyright: `Copyright © 2024–${new Date().getFullYear()} <a href="https://github.com/brenoepics">Breno A.</a>`
    }
  },

  markdown: {
    math: {
      output: 'svg'
    }
  },

  head: [
    ['link', { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' }],
    [
      'meta',
      {
        name: 'description',
        content:
          "Carbon embraces GitHub's monochromatic ethos, offering a theme for VitePress documentation that is sleek, modern, and effortlessly stylish."
      }
    ],
    ['meta', { property: 'og:url', content: 'https://carbon.breno.tech/' }],
    ['meta', { property: 'og:type', content: 'website' }],
    ['meta', { property: 'og:title', content: 'VitePress Carbon' }],
    [
      'meta',
      {
        property: 'og:description',
        content:
          "Carbon embraces GitHub's monochromatic ethos, offering a theme for VitePress documentation that is sleek, modern, and effortlessly stylish."
      }
    ],
    [
      'meta',
      {
        property: 'og:image',
        content: 'https://carbon.breno.tech/site-card.jpg'
      }
    ],
    [
      'meta',
      { property: 'theme-color', name: 'theme-color', content: '#41ad4f' }
    ],
    [
      'meta',
      {
        property: 'twitter:card',
        name: 'twitter:card',
        content: 'summary_large_image'
      }
    ]
  ],

  // Keep third-party scripts out of the document handling a provider key.
  async transformHead(context) {
    const head = (await baseConfig.transformHead?.(context)) ?? []
    if (context.pageData.relativePath === 'generate.md') return head
    return [
      ...head,
      [
        'script',
        {
          async: '',
          src: 'https://www.googletagmanager.com/gtag/js?id=AW-16586074464'
        }
      ],
      [
        'script',
        {},
        `window.dataLayer = window.dataLayer || [];function gtag(){dataLayer.push(arguments);}gtag('js', new Date());gtag('config', 'AW-16586074464');`
      ]
    ]
  },

  vite: {
    build: {
      minify: false
    },
    server: {
      fs: {
        allow: [
          searchForWorkspaceRoot(process.cwd()),
          path.join(__dirname, '../../theme/src/theme/fonts/')
        ]
      }
    }
  }
})
