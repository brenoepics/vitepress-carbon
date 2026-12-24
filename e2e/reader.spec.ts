import { expect, gotoHydrated, test } from './fixtures'

test('the page toolbar exposes keyboard actions and downloads the current Markdown', async ({
  page
}) => {
  await gotoHydrated(page, '/guide/getting-started')
  const trigger = page.getByRole('button', { name: 'Markdown', exact: true })
  await trigger.press('ArrowDown')
  const copy = page.getByRole('menuitem', { name: 'Copy as Markdown' })
  await expect(copy).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(trigger).toBeFocused()

  await trigger.press('Enter')
  await expect(copy).toBeFocused()
  await page.keyboard.press('ArrowDown')
  const download = page.getByRole('menuitem', { name: 'Download as Markdown' })
  await expect(download).toBeFocused()
  const file = page.waitForEvent('download')
  await page.keyboard.press('Enter')
  expect((await file).suggestedFilename()).toBe('getting-started.md')
  await expect(trigger).toBeFocused()
})

test('collapsing the outline does not navigate and section links move focus', async ({
  page
}) => {
  await gotoHydrated(page, '/examples/markdown-examples')
  const outline = page.locator('.VPDocAsideOutline')
  const toggle = outline.getByRole('button', { name: 'Header Anchors' })
  const child = outline.getByRole('link', { name: 'Custom anchors' })
  await toggle.press('Space')
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  await expect(child).toBeHidden()
  await expect(page).toHaveURL(/markdown-examples$/)
  await toggle.press('Enter')
  await expect(child).toBeVisible()
  await child.press('Enter')
  await expect(page.locator('h3#custom-anchors')).toBeFocused()
  await expect(child).toHaveAttribute('aria-current', 'location')
})

test('code groups and raw API output scroll inside narrow articles', async ({
  page
}) => {
  await page.setViewportSize({ width: 320, height: 720 })
  for (const path of ['/examples/api-examples', '/guide/getting-started']) {
    await gotoHydrated(page, path)
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth)
    ).toBe(320)
  }

  const group = page.locator('.vp-code-group').first()
  await group.locator('.tabs').getByText('pnpm', { exact: true }).click()
  await expect(group.locator('.blocks .active')).toContainText('pnpm')
  await expect(group.locator('.blocks > :visible')).toHaveCount(1)
})
