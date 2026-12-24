import { expect, gotoHydrated, test } from './fixtures'

test('Shiki focus reveals context on keyboard focus, hover and high contrast', async ({
  page
}) => {
  await gotoHydrated(page, '/examples/markdown-examples')
  const example = page
    .locator('.vp-doc div[class*="language-"]:has(.has-focused-lines)')
    .first()
  const context = example.locator('.line:not(.has-focus)').first()
  await expect(context).toHaveCSS('filter', /blur/)
  await expect(example.locator('.has-focus').first()).toHaveCSS(
    'filter',
    'none'
  )
  await example.locator('button.copy').focus()
  await expect(context).toHaveCSS('filter', 'none')
  await page.keyboard.press('Tab')
  await example.hover()
  await expect(context).toHaveCSS('filter', 'none')
  await page.mouse.move(0, 0)
  await page.emulateMedia({ contrast: 'more' })
  await expect(context).toHaveCSS('filter', 'none')
})

test('external text links get a single icon and RTL task markers stay on the leading side', async ({
  page
}) => {
  await gotoHydrated(page, '/examples/markdown-examples')
  // The demo runs VitePress 1, so use the markup from the v2 fixture.
  const article = page.locator('.VPDoc .vp-doc').first()
  const icons = await article.evaluate((el) => {
    const root = document.createElement('div')
    root.className = 'external-link-icon-enabled'
    root.dir = 'rtl'
    root.innerHTML = `
      <a href="https://example.org">Example</a>
      <a href="https://example.org" class="no-icon">Example</a>
      <a href="https://example.org" class="vp-external-link-icon"><svg></svg></a>
      <a href="https://example.org"><img alt="Example"></a>
      <ul><li class="task-list-item"><input type="checkbox" disabled class="task-list-item-checkbox">Test</li></ul>
      <sup class="footnote-ref">1</sup>
    `
    el.append(root)
    return Array.from(
      root.querySelectorAll('a'),
      (a) => getComputedStyle(a, '::after').content
    )
  })
  expect(icons[0]).not.toBe('none')
  expect(icons.slice(1)).toEqual(['none', 'none', 'none'])
  const marker = article.locator('.task-list-item-checkbox').last()
  await expect(marker).toHaveCSS('margin-right', /^-/)
  await expect(article.locator('sup.footnote-ref').last()).toHaveCSS(
    'user-select',
    'none'
  )
})
