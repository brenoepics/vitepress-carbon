// @vitest-environment happy-dom
import { afterEach, describe, expect, test } from 'vite-plus/test'
import VPDoc from '../../packages/theme/src/theme/components/VPDoc.vue'
import VPLlmsPageActions from '../../packages/theme/src/theme/components/VPLlmsPageActions.vue'
import { mountWithContext, resetHarnessContext } from '../support/mount.js'

const sidebar = [
  {
    text: 'Guide',
    items: [
      { text: 'Introduction', link: '/guide/introduction' },
      { text: 'Setup', link: '/guide/setup' }
    ]
  }
]

afterEach(resetHarnessContext)

describe('article controls', () => {
  test('page metadata and actions appear once with the active sidebar section', () => {
    const wrapper = mountWithContext(VPDoc, {
      context: {
        theme: {
          sidebar,
          editLink: {
            pattern: 'https://example.com/edit/:path',
            text: 'Propose a change'
          }
        }
      }
    })

    expect(wrapper.get('.content-file .section').text()).toBe('Guide')
    expect(wrapper.findAll('.VPLlmsPageActions')).toHaveLength(1)
    expect(wrapper.findAll('.edit-link-button')).toHaveLength(1)
    expect(wrapper.get('.edit-link-button').attributes('aria-label')).toBe(
      'Propose a change'
    )
    expect(wrapper.findAll('.VPLastUpdated')).toHaveLength(1)
    wrapper.unmount()
  })

  test('disabling page actions and metadata preserves pagination', () => {
    const wrapper = mountWithContext(VPDoc, {
      context: {
        theme: {
          sidebar,
          editLink: { pattern: 'https://example.com/edit/:path' },
          llms: { pageActions: false }
        },
        frontmatter: { editLink: false, lastUpdated: false }
      }
    })

    expect(wrapper.find('.edit-link-button').exists()).toBe(false)
    expect(wrapper.find('.VPLlmsPageActions').exists()).toBe(false)
    expect(wrapper.find('.VPLastUpdated').exists()).toBe(false)
    expect(wrapper.get('.pager-link.next').attributes('href')).toBe(
      '/guide/setup.html'
    )
    wrapper.unmount()
  })

  test('an unlisted page does not point to the first sidebar entry', () => {
    const wrapper = mountWithContext(VPDoc, {
      context: { theme: { sidebar }, page: { relativePath: 'other.md' } }
    })

    expect(wrapper.find('.prev-next').exists()).toBe(false)
    wrapper.unmount()
  })

  test.each([
    ['guide/setup.md', 'guide/setup.md', 'setup.md'],
    ['guide/index.md', 'guide.md', 'guide.md']
  ])(
    'downloads %s from the configured site base',
    async (relativePath, mirror, filename) => {
      const wrapper = mountWithContext(VPLlmsPageActions, {
        context: {
          site: { base: '/docs/' },
          route: { path: '/docs/' + relativePath.replace(/\.md$/, '.html') },
          page: { relativePath },
          theme: { llms: { siteWideLinks: false } }
        }
      })
      await wrapper.get('.trigger').trigger('click')
      const link = wrapper.get('a[download]')
      expect(link.attributes('href')).toBe('/docs/' + mirror)
      expect(link.attributes('download')).toBe(filename)
      wrapper.unmount()
    }
  )
})
