// @vitest-environment happy-dom
import { afterEach, expect, test, vi } from 'vite-plus/test'
import { isDark } from '../../shared/vitepress-harness/module.js'
import VPButton from '../../packages/theme/src/theme/components/VPButton.vue'
import VPIcon from '../../packages/theme/src/theme/components/VPIcon.vue'
import VPNavBarMenu from '../../packages/theme/src/theme/components/VPNavBarMenu.vue'
import VPSponsors from '../../packages/theme/src/theme/components/VPSponsors.vue'
import VPSwitchAppearance from '../../packages/theme/src/theme/components/VPSwitchAppearance.vue'
import VPTeamMembers from '../../packages/theme/src/theme/components/VPTeamMembers.vue'
import { mountWithContext, resetHarnessContext } from '../support/mount.js'

afterEach(() => {
  isDark.value = false
  vi.restoreAllMocks()
  vi.useRealTimers()
  resetHarnessContext()
})

test('the inline switch keeps its accessible name when the localized action changes', async () => {
  const theme = {
    darkModeSwitchLabel: 'Darstellung',
    darkModeSwitchTitle: 'Dunkel',
    lightModeSwitchTitle: 'Hell'
  }
  const wrapper = mountWithContext(VPSwitchAppearance, { context: { theme } })
  expect(wrapper.attributes()).toMatchObject({
    'aria-label': 'Darstellung',
    'aria-checked': 'false',
    title: 'Dunkel'
  })
  await wrapper.trigger('click')
  expect(wrapper.attributes()).toMatchObject({
    'aria-label': 'Darstellung',
    'aria-checked': 'true',
    title: 'Hell'
  })
  wrapper.unmount()
})

test('nav matches a heading even when the URL adds a scroll-to-text directive', () => {
  const link = '/guide/introduction#install:~:text=Setup'
  const route = { path: '/guide/introduction', hash: '#install' }
  const wrapper = mountWithContext(VPNavBarMenu, {
    context: { route, theme: { nav: [{ text: 'Install', link }] } }
  })
  expect(wrapper.get('a').attributes('aria-current')).toBe('page')
  expect(wrapper.get('a').attributes('href')).toContain('#install:~:text=Setup')
  wrapper.unmount()
})

test('external buttons opt out of Markdown link decoration', () => {
  const wrapper = mountWithContext(VPButton, {
    props: { href: 'https://example.com', text: 'Read more' }
  })
  expect(wrapper.classes()).toContain('no-icon')
  wrapper.unmount()
})

test('team cards isolate translated names, preserve action labels, and do not claim personal profiles', () => {
  const members = [
    {
      avatar: '/person.jpg',
      name: 'ليلى',
      title: 'Engineer',
      org: 'Orion',
      desc: '<strong>مساهمة</strong>',
      sponsor: 'https://example.com',
      actionText: 'Support',
      links: [
        { icon: 'github', link: 'https://github.com/example', target: '_self' }
      ]
    }
  ]
  const wrapper = mountWithContext(VPTeamMembers, {
    context: { site: { base: '/docs/' } },
    props: { members }
  })
  expect(wrapper.get('ul > li article h1 bdi').text()).toBe('ليلى')
  expect(wrapper.get('.avatar-img').attributes('src')).toBe('/docs/person.jpg')
  expect(wrapper.get('.desc bdi strong').text()).toBe('مساهمة')
  expect(wrapper.get('.sp-link').text()).toContain('Support')
  expect(wrapper.get('ul.VPSocialLinks > li > a').attributes()).toMatchObject({
    rel: 'noopener',
    target: '_self'
  })
  wrapper.unmount()
})

test('sponsor grids update size and filler slots, keep base paths and tolerate a trailing resize after unmount', async () => {
  vi.useFakeTimers()
  const media = vi.spyOn(window, 'matchMedia')
  const data = Array.from({ length: 3 }, (_, i) => ({
    name: 'Company ' + i,
    url: '/partners/',
    img: '/logo.svg'
  }))
  const wrapper = mountWithContext(VPSponsors, {
    context: { site: { base: '/docs/' } },
    props: { size: 'xmini', data }
  })
  expect(media).toHaveBeenCalledWith('(min-width: 0rem)')
  expect(wrapper.get('ul.vp-sponsor-grid').attributes('data-vp-grid')).toBe('2')
  expect(wrapper.get('li.empty').attributes('aria-hidden')).toBe('true')
  expect(wrapper.get('a').attributes()).toMatchObject({
    href: '/docs/partners/',
    rel: 'sponsored noopener'
  })
  expect(wrapper.get('img').attributes()).toMatchObject({
    src: '/docs/logo.svg',
    alt: 'Company 0'
  })
  expect(wrapper.get('a').text()).toBe('')
  await wrapper.setProps({ size: 'mini', data: data.slice(0, 2) })
  expect(wrapper.get('ul').attributes('data-vp-grid')).toBe('1')
  expect(wrapper.find('.empty').exists()).toBe(false)
  expect(wrapper.findAll('a')).toHaveLength(2)
  window.dispatchEvent(new Event('resize'))
  window.dispatchEvent(new Event('resize'))
  wrapper.unmount()
  vi.runAllTimers()
})

test('qualified Simple Icons still render when the VitePress 2 icon service is unavailable', async () => {
  const wrapper = mountWithContext(VPIcon, {
    props: { icon: 'simple-icons:github' }
  })
  expect(wrapper.get('svg title').text()).toBe('GitHub')
  await wrapper.setProps({ icon: { svg: '<svg id="custom"/>' } })
  expect(wrapper.get('svg').attributes('id')).toBe('custom')
  wrapper.unmount()
})
