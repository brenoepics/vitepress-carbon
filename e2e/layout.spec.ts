import { expect, gotoHydrated, test } from './fixtures'

test('article navigation updates the sidebar, outline and pager together', async ({
  page
}) => {
  await gotoHydrated(page, '/guide/introduction')
  const outline = page.locator('.VPDocAsideOutline')
  const current = page.locator('.VPSidebar [aria-current="page"]')
  await expect(outline).toContainText('Try it online')
  await page.locator('.pager-link.next').click()
  await expect(current).toHaveText('Getting Started')
  await expect(outline).toContainText('Prerequisites')
  await expect(outline).not.toContainText('Try it online')
  await expect(page.locator('.pager-link.next')).toContainText('Configuration')
  await page.goBack()
  await expect(current).toHaveText('Introduction')
  await expect(outline).toContainText('Try it online')
})

test('tablet anchors clear both the top bar and the local outline', async ({
  page
}) => {
  await page.setViewportSize({ width: 768, height: 820 })
  await gotoHydrated(page, '/examples/markdown-examples')
  const local = page.locator('.VPLocalNav')
  await local.locator('.VPLocalNavOutlineDropdown button').click()
  await local
    .getByRole('link', { name: 'Custom Containers', exact: true })
    .click()
  const heading = page.locator('h2#custom-containers')
  await expect(heading).toBeFocused()
  await expect(heading).toBeInViewport()
  const bottom = await local.evaluate((el) => el.getBoundingClientRect().bottom)
  expect(
    await heading.evaluate((el) => el.getBoundingClientRect().top)
  ).toBeGreaterThan(bottom)
})

test('VitePress 2 Shiki tokens retain both color schemes without a vp-code class', async ({
  page
}) => {
  await gotoHydrated(page, '/guide/getting-started')
  const token = page.locator('pre.shiki span[style*="--shiki-"]').first()
  await token.evaluate((el) => {
    el.closest('pre')?.classList.remove('vp-code')
    el.style.setProperty('--shiki-light', 'rgb(18, 34, 50)')
    el.style.setProperty('--shiki-dark', 'rgb(218, 234, 250)')
  })
  for (const dark of [true, false]) {
    await page.evaluate(
      (value) => document.documentElement.classList.toggle('dark', value),
      dark
    )
    await expect(token).toHaveCSS(
      'color',
      dark ? 'rgb(218, 234, 250)' : 'rgb(18, 34, 50)'
    )
  }
})
