// @vitest-environment happy-dom
import { afterEach, describe, expect, test, vi } from 'vite-plus/test'
import { defineComponent, h, nextTick, onUpdated } from 'vue'
import Layout from '../../packages/theme/src/theme/Layout.vue'
import VPContent from '../../packages/theme/src/theme/components/VPContent.vue'
import VPDocFooter from '../../packages/theme/src/theme/components/VPDocFooter.vue'
import VPSidebar from '../../packages/theme/src/theme/components/VPSidebar.vue'
import { useLayout } from '../../packages/theme/src/theme/composables/layout.js'
import { useLocalNav } from '../../packages/theme/src/theme/composables/local-nav.js'
import { useSidebar } from '../../packages/theme/src/theme/composables/sidebar.js'
import { harnessState } from '../../shared/vitepress-harness/context.js'
import { mountWithContext, resetHarnessContext } from '../support/mount.js'

const sidebar = {
  'guide/': {
    base: '/guide/',
    items: [
      {
        text: 'Guide',
        items: [{ text: 'Introduction', link: '/introduction' }]
      },
      { text: 'Install', link: 'introduction#install' },
      { text: 'Setup', link: 'setup', docFooterText: 'Next steps' },
      {
        text: 'Forum',
        link: 'https://example.org/',
        target: '_self',
        rel: 'help'
      }
    ]
  },
  '/guide/api/': [{ text: 'Methods', link: '/guide/api/methods' }]
}

afterEach(() => {
  vi.restoreAllMocks()
  resetHarnessContext()
})

describe('shared layout', () => {
  test('one outline scan serves multiple consumers and a same-section navigation reuses sidebar groups', async () => {
    const scans = vi.spyOn(document, 'querySelectorAll')
    const updated = vi.fn()
    const Probe = defineComponent({
      setup() {
        const layout = useLayout()
        expect(useLocalNav().headers).toBe(layout.headers)
        expect(useSidebar().sidebar).toBe(layout.sidebar)
        onUpdated(updated)
        return () => h('span', layout.sidebarGroups.value.length)
      }
    })
    const wrapper = mountWithContext(
      defineComponent({
        setup() {
          const state = useLayout()
          expect(useSidebar()).toBe(state)
          expect(useLocalNav().headers).toBe(state.headers)
          return () => h('div', [h(Probe), h(Probe)])
        }
      }),
      { context: { theme: { sidebar } } }
    )
    await nextTick()
    expect(
      scans.mock.calls.filter(([selector]) => selector.includes('.VPDoc'))
    ).toHaveLength(1)
    expect(wrapper.text()).toBe('22')
    harnessState.value.page.relativePath = 'guide/setup.md'
    await nextTick()
    expect(updated).not.toHaveBeenCalled()
    harnessState.value.page.relativePath = 'guide/api/methods.md'
    await nextTick()
    expect(updated).toHaveBeenCalledTimes(2)
    expect(wrapper.text()).toBe('11')
    wrapper.unmount()
  })

  test('ignored sections and footnote markers stay out of the nested outline', async () => {
    const wrapper = mountWithContext(VPContent, {
      context: {
        theme: { outline: 'deep', outlineTitle: 'Sections' },
        site: {
          contentProps: {
            html: `
        <h2 id="a">Install<sup class="footnote-ref">[1]</sup></h2>
        <h3 id="b" class="ignore-header">Hidden</h3>
        <h4 id="c">Hidden child</h4>
        <h3 id="d">Configure</h3>
        <h4 id="e">Options</h4>
        <h2 id="f">Appendix</h2>`
          }
        }
      }
    })
    await nextTick()
    expect(
      wrapper.findAll('.vp-outline-li').map((link) => link.text())
    ).toEqual(['Install', 'Configure', 'Options', 'Appendix'])
    expect(wrapper.find('.nested .nested a').text()).toBe('Options')
    expect(wrapper.get('.outline-title').text()).toBe('Sections')
    harnessState.value.frontmatter.outline = false
    await nextTick()
    expect(wrapper.find('.VPDocAsideOutline').exists()).toBe(false)
    wrapper.unmount()
  })

  test('links following a group stay outside it and activate on route changes', async () => {
    const wrapper = mountWithContext(VPSidebar, {
      context: { theme: { sidebar } },
      props: { open: false }
    })
    expect(wrapper.findAll('.group')).toHaveLength(2)
    expect(wrapper.findAll('.group')[0].text()).toBe('GuideIntroduction')
    expect(wrapper.get('[aria-current="page"]').text()).toBe('Introduction')
    harnessState.value.page.relativePath = 'guide/setup.md'
    await nextTick()
    expect(wrapper.get('[aria-current="page"]').text()).toBe('Setup')
    expect(wrapper.get('a[rel="help"]').attributes('href')).toBe(
      'https://example.org/'
    )
    wrapper.unmount()
  })

  test('the pager skips repeated anchors and honors labels and link attributes', async () => {
    const wrapper = mountWithContext(VPDocFooter, {
      context: { theme: { sidebar } }
    })
    expect(wrapper.get('.next .title').text()).toBe('Next steps')
    harnessState.value.page.relativePath = 'guide/setup.md'
    harnessState.value.frontmatter.prev = 'Back to intro'
    await nextTick()
    expect(wrapper.get('.prev .title').text()).toBe('Back to intro')
    expect(wrapper.get('.next').attributes()).toMatchObject({
      target: '_self',
      rel: 'help'
    })
    harnessState.value.frontmatter.next = {
      text: 'Forum',
      target: '_blank',
      rel: 'noopener'
    }
    await nextTick()
    expect(wrapper.get('.next').attributes()).toMatchObject({
      target: '_blank',
      rel: 'noopener'
    })
    wrapper.unmount()
  })

  test.each(['home', 'doc', 'page'])(
    'a registered %s layout takes precedence and accepts isHome',
    (name) => {
      const wrapper = mountWithContext(VPContent, {
        context: {
          theme: { sidebar },
          frontmatter: {
            layout: name === 'doc' ? undefined : name,
            isHome: true
          }
        },
        global: { components: { [name]: () => h('p', 'Custom layout') } }
      })
      expect(wrapper.classes()).toContain('is-home')
      expect(wrapper.classes()).not.toContain('has-sidebar')
      expect(wrapper.text()).toBe('Custom layout')
      wrapper.unmount()
    }
  )

  test('the full layout forwards the hero action slot and supports unstyled home content', async () => {
    const wrapper = mountWithContext(Layout, {
      context: {
        theme: { externalLinkIcon: true, gradedContainers: true },
        frontmatter: {
          layout: 'home',
          hero: {
            name: 'Carbon',
            actions: [{ text: 'Install', link: '/install' }]
          }
        },
        site: { contentProps: { html: '<p>Overview</p>' } }
      },
      slots: { 'home-hero-actions-before-actions': '<button>Try</button>' },
      global: { stubs: { VPNav: true, VPFooter: true } }
    })
    wrapper.findComponent({ name: 'VPNav' }).vm.$emit('screen-change', true)
    await nextTick()
    expect(wrapper.get('.VPSkipLink').element.hasAttribute('inert')).toBe(true)
    expect(wrapper.get('.VPContent').element.hasAttribute('inert')).toBe(true)
    wrapper.findComponent({ name: 'VPNav' }).vm.$emit('screen-change', false)
    await nextTick()
    expect(wrapper.get('.VPContent').element.hasAttribute('inert')).toBe(false)
    expect(wrapper.classes()).toContain('vp-graded-containers')
    expect(wrapper.get('.VPHome').classes()).toContain(
      'external-link-icon-enabled'
    )
    expect(wrapper.get('.actions').text()).toBe('TryInstall')
    expect(wrapper.get('.VPHomeContent .vp-doc').text()).toBe('Overview')
    harnessState.value.frontmatter.markdownStyles = false
    await nextTick()
    expect(wrapper.find('.VPHomeContent').exists()).toBe(false)
    expect(wrapper.get('.VPHome').text()).toContain('Overview')
    wrapper.unmount()
  })
})
