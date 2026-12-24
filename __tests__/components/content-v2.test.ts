// @vitest-environment happy-dom
import { afterEach, describe, expect, test } from 'vite-plus/test'
import { nextTick } from 'vue'
import Layout from '../../packages/theme/src/theme/Layout.vue'
import VPDocFooter from '../../packages/theme/src/theme/components/VPDocFooter.vue'
import VPFeatures from '../../packages/theme/src/theme/components/VPFeatures.vue'
import VPHero from '../../packages/theme/src/theme/components/VPHero.vue'
import VPHighlight from '../../packages/theme/src/theme/components/VPHighlight.vue'
import VPHomeHero from '../../packages/theme/src/theme/components/VPHomeHero.vue'
import VPLocalNav from '../../packages/theme/src/theme/components/VPLocalNav.vue'
import { isSidebarLinkActive } from '../../packages/theme/src/theme/support/sidebar.js'
import { harnessState } from '../../shared/vitepress-harness/context.js'
import { mountWithContext, resetHarnessContext } from '../support/mount.js'

afterEach(resetHarnessContext)

describe('home content', () => {
  test('a standalone hero supports a text-only heading and a custom image', () => {
    const wrapper = mountWithContext(VPHero, {
      props: { text: 'Read the <em>guide</em>' },
      slots: { 'home-hero-image': '<img alt="Site emblem">' }
    })
    expect(wrapper.get('h1').text()).toBe('Read the guide')
    expect(wrapper.get('.image img').attributes('alt')).toBe('Site emblem')
    wrapper.unmount()
  })

  test('the hero highlight follows frontmatter and resolves both logo variants under the site base', async () => {
    const hero = { name: 'Handbook' }
    const wrapper = mountWithContext(VPHomeHero, {
      context: { site: { base: '/handbook/' }, frontmatter: { hero } }
    })
    expect(wrapper.find('.git-highlight').exists()).toBe(false)
    expect(wrapper.classes()).not.toContain('has-highlight')
    harnessState.value.frontmatter.hero = {
      ...hero,
      icon: {
        light: '/day.svg',
        dark: '/night.svg',
        alt: 'Logo',
        wrap: true,
        width: '20'
      }
    }
    await nextTick()
    expect(wrapper.classes()).toContain('has-highlight')
    const logo = wrapper.get('.git-highlight .icon .icon')
    expect(logo.get('img.dark').attributes()).toMatchObject({
      src: '/handbook/night.svg',
      alt: 'Logo',
      width: '20',
      height: '24'
    })
    expect(logo.get('img.light').attributes('src')).toBe('/handbook/day.svg')
    wrapper.unmount()
  })

  test('the standalone highlight renders a code icon and updates custom colors without mutating the stops', async () => {
    const colors = ['transparent', 'currentColor']
    const wrapper = mountWithContext(VPHighlight, {
      props: { stringHighlightColors: colors }
    })
    expect(wrapper.get('svg').attributes('aria-hidden')).toBe('true')
    expect(wrapper.find('img').exists()).toBe(false)
    expect(wrapper.find('.glowing-active').exists()).toBe(false)
    const line = () =>
      (wrapper.element as HTMLElement).style.getPropertyValue(
        '--vp-highlight-line'
      )
    expect(line()).toBe('linear-gradient(transparent, currentColor)')
    expect(colors).toEqual(['transparent', 'currentColor'])
    await wrapper.setProps({
      stringHighlightColors: ['currentColor'],
      glowingActive: true,
      icon: '<svg aria-hidden="true"></svg>'
    })
    expect(line()).toBe('currentColor')
    expect(wrapper.find('.glowing-active .markup svg').exists()).toBe(true)
    await wrapper.setProps({ stringHighlightColors: [] })
    expect(line()).toBe('none')
    wrapper.unmount()
  })

  test('a feature title, details and call to action share a single link', () => {
    const wrapper = mountWithContext(VPFeatures, {
      context: { site: { base: '/handbook/' } },
      props: {
        features: [
          {
            title: 'Start',
            details: ['Learn', 'Build'],
            link: '/guide',
            linkText: 'Go',
            target: '_blank',
            rel: 'help'
          },
          { title: 'Read only' }
        ]
      }
    })
    expect(wrapper.findAll('ul.items > li.grid-2')).toHaveLength(2)
    expect(wrapper.findAll('a')).toHaveLength(1)
    const link = wrapper.get('a')
    expect(link.attributes()).toMatchObject({
      href: '/handbook/guide.html',
      target: '_blank',
      rel: 'help'
    })
    expect(link.get('h2').text()).toBe('Start')
    expect(link.get('.details').text()).toBe('LearnBuild')
    expect(link.get('.link-text').text()).toBe('Go')
    wrapper.unmount()
  })
})

describe('extension slots and frontmatter', () => {
  test('the outline includes custom headings and aside slots follow page settings', async () => {
    const wrapper = mountWithContext(Layout, {
      context: {
        theme: { sidebar: [{ text: 'Guide', link: '/guide/introduction' }] },
        frontmatter: { aside: 'left' },
        site: { contentProps: { html: '<h2 id="article">Article</h2>' } }
      },
      global: { stubs: { VPNav: true, VPFooter: true } },
      slots: {
        'doc-before': '<h2 id="before">Before</h2>',
        'doc-after': '<h2 id="after">After</h2>',
        'doc-footer-before': '<span>Page history</span>',
        'aside-ads-before': '<span>More links</span>',
        'sidebar-nav-before': '<span>Manual</span>'
      }
    })
    await nextTick()
    expect(wrapper.get('.VPSidebar').text()).toContain('Manual')
    expect(wrapper.get('.VPDocFooter').text()).toContain('Page history')
    expect(wrapper.get('.left-aside').text()).toContain('More links')
    expect(wrapper.get('.outline-title').attributes()).toMatchObject({
      role: 'heading',
      'aria-level': '2'
    })
    expect(
      wrapper.findAll('.VPDocAsideOutline a').map((a) => a.attributes('title'))
    ).toEqual(['Before', 'Article', 'After'])
    harnessState.value.frontmatter.aside = false
    harnessState.value.frontmatter.sidebar = false
    await nextTick()
    expect(wrapper.find('.VPDocAside').exists()).toBe(false)
    expect(wrapper.find('.VPSidebar').exists()).toBe(false)
    wrapper.unmount()
  })

  test('layout false bypasses page chrome and preserves the page content', () => {
    const wrapper = mountWithContext(Layout, {
      context: {
        frontmatter: { layout: false },
        site: { contentProps: { html: '<p>Plain content</p>' } }
      }
    })
    expect(wrapper.find('.Layout').exists()).toBe(false)
    expect(wrapper.text()).toBe('Plain content')
    wrapper.unmount()
  })

  test('top controls respect the measured nav height for rem-based CSS variables', async () => {
    const nav = document.createElement('div')
    nav.className = 'VPNavBar'
    nav.style.setProperty('--vp-nav-height', '4rem')
    Object.defineProperty(nav, 'offsetHeight', { value: 64 })
    document.body.prepend(nav)
    const wrapper = mountWithContext(VPLocalNav, { props: { open: false } })
    await nextTick()
    expect(wrapper.find('.VPLocalNav').exists()).toBe(false)
    wrapper.unmount()
    nav.remove()
  })
})

describe('sidebar and page metadata', () => {
  test('encoded heading IDs and text fragments activate the intended link', () => {
    expect(
      isSidebarLinkActive(
        'guide.md',
        '/guide#résumé',
        '#r%C3%A9sum%C3%A9:~:text=Welcome'
      )
    ).toBe(true)
    expect(
      isSidebarLinkActive('guide.md', '/guide#other', '#r%C3%A9sum%C3%A9')
    ).toBe(false)
    expect(isSidebarLinkActive('guide.md', '/guide#50%', '#50%')).toBe(true)
  })

  test('page timestamp fallback, language changes and pager labels remain reactive', async () => {
    const wrapper = mountWithContext(VPDocFooter, {
      context: {
        site: { lang: 'fr-FR' },
        theme: { docFooter: { next: true }, lastUpdatedText: 'Modification' },
        frontmatter: {
          lastUpdated: 'invalid date',
          next: { text: 'Next', link: '/next' }
        }
      }
    })
    await nextTick()
    expect(wrapper.get('time').attributes('datetime')).toBe(
      '2023-11-14T22:13:20.000Z'
    )
    expect(wrapper.get('time').attributes('lang')).toBe(navigator.language)
    expect(wrapper.get('.VPLastUpdated').text()).toContain('Modification')
    expect(wrapper.get('.next .desc').text()).toBe('Next page')
    harnessState.value.theme.lastUpdated = {
      formatOptions: { forceLocale: true, year: 'numeric' }
    }
    harnessState.value.frontmatter.lastUpdated = '2025-05-10'
    await nextTick()
    expect(wrapper.get('time').text()).toBe('2025')
    expect(wrapper.get('time').attributes('lang')).toBeUndefined()
    wrapper.unmount()
  })
})
