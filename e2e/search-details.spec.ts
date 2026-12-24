import { expect, gotoHydrated, test } from './fixtures'

test('detailed search preserves the keyboard selection and caches page text', async ({
  page
}) => {
  await gotoHydrated(page, '/guide/introduction')
  await page.keyboard.press('/')
  const dialog = page.getByRole('dialog')
  const search = dialog.getByRole('combobox')
  await expect(search).toBeFocused()
  const paths: string[] = []
  page.on('request', (request) => {
    if (request.resourceType() === 'fetch')
      paths.push(new URL(request.url()).pathname)
  })
  await search.fill('getting started')
  await expect(dialog.getByRole('option').nth(1)).toBeVisible()
  expect(paths).toHaveLength(0)
  await page.evaluate(() => document.documentElement.classList.add('mac'))
  await search.press('Control+n')
  await expect(search).toHaveAttribute(
    'aria-activedescendant',
    'localsearch-item-1'
  )
  const details = dialog.getByRole('button', { name: 'Display detailed list' })
  await details.click()
  await expect(dialog.locator('.excerpt').first()).toBeVisible()
  await expect(search).toBeFocused()
  await expect(search).toHaveAttribute(
    'aria-activedescendant',
    'localsearch-item-1'
  )
  expect(paths.length).toBeGreaterThan(0)
  expect(new Set(paths).size).toBe(paths.length)
  const count = paths.length
  await details.click()
  await expect(dialog.locator('.excerpt')).toHaveCount(0)
  await details.click()
  await expect(dialog.locator('.excerpt').first()).toBeVisible()
  expect(paths).toHaveLength(count)
  await search.press('Control+p')
  await expect(search).toHaveAttribute(
    'aria-activedescendant',
    'localsearch-item-0'
  )
})

test('search keeps a selected result visible as excerpts expand', async ({
  page
}) => {
  await gotoHydrated(page, '/guide/introduction')
  await page.setViewportSize({ width: 900, height: 450 })
  await page.keyboard.press('/')
  const input = page.getByRole('combobox')
  await input.fill('guide')
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByRole('option').nth(4)).toBeVisible()
  await input.press('ArrowUp')
  const selected = dialog.locator('.result.selected')
  const target = await selected.getAttribute('href')
  const toggle = dialog.getByRole('button', { name: 'Display detailed list' })
  await toggle.click()
  await expect(dialog.locator('.excerpt').first()).toBeVisible()
  await expect(selected).toHaveAttribute('href', target!)
  await expect(selected).toBeInViewport()
  await input.dispatchEvent('keydown', { key: 'Escape', isComposing: true })
  await expect(input).toBeFocused()
  await input.press('Escape')
  await expect(dialog).toBeHidden()
})
