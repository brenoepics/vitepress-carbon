// @vitest-environment happy-dom
import { afterEach, describe, expect, test, vi } from 'vite-plus/test'
import { nextTick } from 'vue'
import VPButton from '../../packages/theme/src/theme/components/VPButton.vue'
import VPBadge from '../../packages/theme/src/theme/components/VPBadge.vue'
import VPFeature from '../../packages/theme/src/theme/components/VPFeature.vue'
import VPImage from '../../packages/theme/src/theme/components/VPImage.vue'
import NotFound from '../../packages/theme/src/theme/NotFound.vue'
import VPSkipLink from '../../packages/theme/src/theme/components/VPSkipLink.vue'
import { mountWithContext, resetHarnessContext } from '../support/mount.js'

afterEach(resetHarnessContext)

describe('VitePress component contracts', () => {
  test('respects explicit button tags and slotted labels', () => {
    const wrapper = mountWithContext(VPButton, {
      props: { tag: 'button', text: 'fallback' },
      slots: { default: 'Open example' }
    })
    expect(wrapper.get('button').text()).toBe('Open example')
    wrapper.unmount()
  })

  test('retains text props and external link defaults', () => {
    const wrapper = mountWithContext(VPButton, {
      props: { href: 'https://example.com/', text: 'Open example' }
    })
    expect(wrapper.get('a').text()).toBe('Open example')
    expect(wrapper.get('a').attributes('target')).toBe('_blank')
    wrapper.unmount()
  })

  test.each(['note', 'important', 'caution'])('renders %s badges', (type) => {
    const badge = mountWithContext(VPBadge, { props: { text: 'Beta', type } })
    expect(badge.get('.' + type).text()).toBe('Beta')
    badge.unmount()
  })

  test('honors the alt override for both themed images', () => {
    const wrapper = mountWithContext(VPImage, {
      props: {
        image: { light: '/light.svg', dark: '/dark.svg', alt: 'Logo' },
        alt: ''
      }
    })
    expect(wrapper.findAll('img').map((img) => img.attributes('alt'))).toEqual([
      '',
      ''
    ])
    wrapper.unmount()
  })

  test('uses localized skip text and configured 404 link', () => {
    const context = {
      theme: { skipToContentLabel: 'Zum Inhalt', notFound: { link: '/help' } }
    }
    const skip = mountWithContext(VPSkipLink, { context })
    expect(skip.get('a').text()).toBe('Zum Inhalt')
    skip.unmount()
    const page = mountWithContext(NotFound, { context })
    expect(page.get('a').attributes('href')).toBe('/help')
    page.unmount()
  })

  test('feature lists have one destination and no pointer-driven component updates', async () => {
    const updated = vi.fn()
    const wrapper = mountWithContext(VPFeature, {
      props: {
        title: 'Configuration',
        details: ['One', 'Two'],
        link: '/setup',
        linkText: 'Read'
      },
      global: { mixins: [{ updated }] }
    })
    expect(wrapper.findAll('li').map((li) => li.text())).toEqual(['One', 'Two'])
    expect(wrapper.findAll('[href]')).toHaveLength(1)
    const measure = vi.spyOn(wrapper.element, 'getBoundingClientRect')
    for (let clientX = 1; clientX <= 10; clientX++) {
      wrapper.element.dispatchEvent(new MouseEvent('mousemove', { clientX }))
      await nextTick()
    }
    expect(measure).not.toHaveBeenCalled()
    expect(updated).not.toHaveBeenCalled()
    measure.mockRestore()
    wrapper.unmount()
  })
})
