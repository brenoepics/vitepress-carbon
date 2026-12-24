// @vitest-environment happy-dom
import { afterEach, expect, test } from 'vite-plus/test'
import { defineComponent, h } from 'vue'
import type { CarbonTheme } from '../../packages/theme/src/theme/CarbonTheme.js'
import VPLink from '../../packages/theme/src/theme/components/VPLink.vue'
import VPNavBarTitle from '../../packages/theme/src/theme/components/VPNavBarTitle.vue'
import VPNavScreenAppearance from '../../packages/theme/src/theme/components/VPNavScreenAppearance.vue'
import VPNavBarMenu from '../../packages/theme/src/theme/components/VPNavBarMenu.vue'
import VPNavBarHamburger from '../../packages/theme/src/theme/components/VPNavBarHamburger.vue'
import VPNavBarExtra from '../../packages/theme/src/theme/components/VPNavBarExtra.vue'
import VPNavBarTranslations from '../../packages/theme/src/theme/components/VPNavBarTranslations.vue'
import VPNavScreenMenu from '../../packages/theme/src/theme/components/VPNavScreenMenu.vue'
import VPSocialLinks from '../../packages/theme/src/theme/components/VPSocialLinks.vue'
import { fitNavigation } from '../../packages/theme/src/theme/composables/nav-overflow.js'
import { mountWithContext, resetHarnessContext } from '../support/mount.js'

afterEach(resetHarnessContext)

const jump: CarbonTheme.NavItemWithLink = {
  text: 'Current file',
  link: (page) => '/' + page.relativePath,
  noIcon: true
}

for (const menu of [VPNavBarMenu, VPNavScreenMenu]) {
  test(`${menu.__name} resolves page functions and custom components inside groups`, () => {
    const nav: CarbonTheme.NavItem[] = [
      { text: 'Current', items: [jump, { component: 'Widget' }] },
      { text: 'Guide', link: () => '/guide/', activeMatch: '^/guide/' }
    ]
    const wrapper = mountWithContext(menu, {
      context: { theme: { nav, navMenuLabel: 'Documentation' } },
      global: {
        components: {
          Widget: defineComponent({
            props: { menu: Boolean, screenMenu: Boolean },
            setup: (props) => () =>
              h(
                'span',
                props.menu ? 'dropdown' : props.screenMenu ? 'mobile' : ''
              )
          })
        }
      }
    })
    expect(wrapper.get('nav').attributes('aria-label')).toBe('Documentation')
    const [current, section] = wrapper.findAll('a')
    expect(current.attributes('href')).toBe('/guide/introduction.html')
    expect(current.attributes('aria-current')).toBe('page')
    expect(current.classes()).toContain('no-icon')
    expect(section.classes()).toContain('active')
    expect(section.attributes('aria-current')).toBeUndefined()
    expect(wrapper.text()).toContain(
      menu === VPNavBarMenu ? 'dropdown' : 'mobile'
    )
    wrapper.unmount()
  })
}

test('locale switching preserves route state unless the site supplies its own URL', () => {
  const site = {
    locales: {
      root: { label: 'English' },
      ar: { label: 'العربية', lang: 'ar', dir: 'rtl' }
    }
  }
  const route = {
    path: '/guide/introduction',
    query: '?release=2',
    hash: '#install'
  }
  const routing: CarbonTheme.I18nRouting = (data, current, key) =>
    `https://example.org/${key}/${data.localeIndex.value}${current.path}`
  for (const [i18nRouting, expected] of [
    [true, '/ar/guide/introduction.html?release=2#install'],
    [false, '/ar/?release=2#install'],
    [routing, 'https://example.org/ar/root/guide/introduction']
  ] as const) {
    const wrapper = mountWithContext(VPNavBarTranslations, {
      context: { site, route, theme: { i18nRouting } }
    })
    const anchor = wrapper.get('a')
    expect(anchor.attributes()).toMatchObject({
      href: expected,
      hreflang: 'ar',
      lang: 'ar',
      dir: 'rtl',
      rel: 'alternate'
    })
    expect(anchor.attributes('target')).toBeUndefined()
    wrapper.unmount()
  }
})

test('external override and a relative base preserve same-tab locale navigation', () => {
  const link = mountWithContext(VPLink, {
    context: { site: { base: './' } },
    props: { href: '/guide/?version=2#navigation', external: false }
  })
  expect(link.attributes('href')).toBe(
    './guide/index.html?version=2#navigation'
  )
  expect(link.classes()).not.toContain('vp-external-link-icon')
  link.unmount()
})

test('social links honor targets, prefer bundled icons and accept qualified collection names', () => {
  const links: CarbonTheme.SocialLink[] = [
    { link: 'https://github.com/example', icon: 'github', target: '_self' },
    { link: '/community/', icon: 'logos:vue', ariaLabel: 'Community' },
    { link: 'https://example.org', icon: { svg: '<svg id="custom"/>' } }
  ]
  const wrapper = mountWithContext(VPSocialLinks, { props: { links } })
  const [github, community, external] = wrapper.findAll('a')
  expect(github.find('svg').exists()).toBe(true)
  expect(github.attributes('target')).toBe('_self')
  expect(community.attributes('target')).toBeUndefined()
  expect(community.attributes('aria-label')).toBe('Community')
  expect(external.find('#custom').exists()).toBe(true)
  expect(external.attributes('target')).toBe('_blank')
  expect(external.attributes('rel')).toBe('me noopener')
  wrapper.unmount()
})

test('overflow prioritizes links then translations, appearance and socials', () => {
  const controls = { translations: 25, appearance: 35, social: 60 }
  const fit = (width: number) => fitNavigation(width, 30, [100, 80], controls)
  expect(fit(300).count).toBe(Infinity)
  expect(fit(270)).toEqual({
    count: 2,
    social: false,
    appearance: true,
    translations: true
  })
  expect(fit(235)).toEqual({
    count: 2,
    social: false,
    appearance: false,
    translations: true
  })
  expect(fit(200).count).toBe(1)
  expect(fit(120).count).toBe(0)
})

test('custom menu names and nested groups survive moving into the overflow menu', () => {
  const theme = {
    mobileMenuLabel: 'Navigation',
    extraMenuLabel: 'Additional links',
    nav: [{ text: 'Docs', items: [{ text: 'Pages', items: [jump] }] }]
  }
  const button = mountWithContext(VPNavBarHamburger, {
    context: { theme },
    props: { active: false }
  })
  expect(button.attributes('aria-label')).toBe('Navigation')
  button.unmount()
  const extra = mountWithContext(VPNavBarExtra, {
    context: { theme },
    props: {
      fit: { count: 0, translations: true, appearance: true, social: true }
    }
  })
  expect(extra.get('button').attributes('aria-label')).toBe('Additional links')
  expect(extra.get('a').attributes('href')).toBe('/guide/introduction.html')
  extra.unmount()
})

test('a logo-only home link has a name and formatted titles expose the full text', () => {
  const logo = mountWithContext(VPNavBarTitle, {
    context: { theme: { siteTitle: false, logo: '/logo.svg' } }
  })
  expect(logo.get('a').attributes('aria-label')).toBe('VitePress Carbon')
  logo.unmount()

  const title = mountWithContext(VPNavBarTitle, {
    context: { theme: { siteTitle: 'Orion &amp; <strong>Docs</strong>' } }
  })
  expect(title.get('a').attributes('title')).toBe('Orion & Docs')
  expect(title.get('strong').text()).toBe('Docs')
  title.unmount()
})

test('untitled menu groups keep an accessible name on both screen sizes', () => {
  const context = {
    theme: { extraMenuLabel: 'Resources', nav: [{ items: [jump] }] }
  }
  const bar = mountWithContext(VPNavBarMenu, { context })
  expect(bar.get('button').attributes('aria-label')).toBe('Resources')
  bar.unmount()
  const screen = mountWithContext(VPNavScreenMenu, { context })
  expect(screen.get('button').text()).toBe('Resources')
  screen.unmount()
})

test('appearance switches in the overflow and mobile menus use their visible labels', () => {
  for (const component of [VPNavScreenAppearance, VPNavBarExtra]) {
    const wrapper = mountWithContext(component, {
      context: { theme: { darkModeSwitchLabel: 'Color mode' } }
    })
    const label = wrapper.get('p')
    expect(label.text()).toBe('Color mode')
    expect(label.attributes('id')).toBeTruthy()
    expect(wrapper.get('[role="switch"]').attributes('aria-labelledby')).toBe(
      label.attributes('id')
    )
    wrapper.unmount()
  }
})
