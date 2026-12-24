import { expect, gotoHydrated, test } from './fixtures'

test('global navigation supports keyboard selection, Escape and click dismissal', async ({
  page
}) => {
  await gotoHydrated(page, '/guide/introduction')
  const menu = page.locator('.VPNavBarMenu')
  const guide = menu.getByRole('button', { name: 'Guide' })
  await guide.focus()
  await expect(guide).toHaveAttribute('aria-expanded', 'false')
  await guide.press('ArrowDown')
  await expect(guide).toHaveAttribute('aria-expanded', 'true')
  await expect(menu.getByRole('link', { name: 'Introduction' })).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await expect(
    menu.getByRole('link', { name: 'Getting Started' })
  ).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(guide).toBeFocused()
  await expect(guide).toHaveAttribute('aria-expanded', 'false')
  await guide.click()
  await expect(menu.getByRole('link', { name: 'Introduction' })).toBeVisible()
  await page.locator('.vp-doc h1').click()
  await expect(guide).toHaveAttribute('aria-expanded', 'false')
})

test('slash opens local search with destinations, keyboard selection and a resettable empty state', async ({
  page
}) => {
  await gotoHydrated(page, '/guide/introduction')
  await page.keyboard.press('/')
  const search = page.getByRole('dialog').getByRole('combobox')
  await expect(search).toBeFocused({ timeout: 15_000 })
  await expect(
    page.getByRole('option', { name: 'Getting Started' })
  ).toBeVisible()
  await search.fill('zzzzunmatchabledoc')
  await expect(page.getByRole('status')).toContainText('No results')
  await expect(search).toHaveAttribute('aria-expanded', 'false')
  await page.getByRole('button', { name: 'Reset search' }).click()
  await expect(search).toHaveValue('')
  await expect(search).toBeFocused()
  await search.press('ArrowDown')
  await expect(search).toHaveAttribute(
    'aria-activedescendant',
    'localsearch-item-1'
  )
  const destination = await page
    .locator('#localsearch-item-1')
    .getAttribute('href')
  await search.press('Enter')
  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(page).toHaveURL(destination!)
  await expect(
    page.locator('.VPSidebar [aria-current="page"]')
  ).toHaveAttribute('href', destination!)
})

test('switching from tablet drawer to desktop sidebar releases scroll and focus', async ({
  page
}) => {
  await page.setViewportSize({ width: 768, height: 860 })
  await gotoHydrated(page, '/guide/introduction')
  await page.locator('.VPLocalNav .menu').click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.setViewportSize({ width: 960, height: 860 })
  await expect(page.locator('.VPSidebar')).toBeVisible()
  await expect(page.locator('.VPSidebar')).not.toHaveClass(/\bopen\b/)
  await expect(page.locator('body')).not.toHaveCSS('overflow', 'hidden')
  await expect(page.locator('.VPBackdrop')).toBeHidden()
})

test('detailed search loads production excerpts and supports returning to compact results', async ({
  page
}) => {
  await gotoHydrated(page, '/guide/introduction')
  await page.locator('.DocSearch-Button').click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('combobox').fill('getting started')
  const details = dialog.getByRole('button', { name: 'Display detailed list' })
  await details.click()
  await expect(details).toHaveAttribute('aria-pressed', 'true')
  await expect(dialog.locator('.excerpt').first()).toBeVisible({
    timeout: 15_000
  })
  await details.click()
  await expect(dialog.locator('.excerpt')).toHaveCount(0)
})

test('closing local search returns focus to the keyboard opener', async ({
  page
}) => {
  await gotoHydrated(page, '/guide/introduction')
  const button = page.getByRole('button', { name: 'Search docs', exact: true })
  await button.press('Enter')
  await expect(page.getByRole('combobox')).toBeFocused({ timeout: 15_000 })
  await page.keyboard.press('Escape')
  await expect(button).toBeFocused()
})
