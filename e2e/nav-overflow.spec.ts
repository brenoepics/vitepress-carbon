import { expect, gotoHydrated, test } from './fixtures'

test('the toolbar moves long menu entries into More options and restores them when space returns', async ({
  page
}) => {
  await gotoHydrated(page, '/guide/introduction')
  const bar = page.locator('.VPNavBar')
  const guide = bar.getByRole('button', { name: 'Guide' })
  await expect(guide).toBeVisible()
  const extra = bar.getByRole('button', { name: 'More options' })
  // Simulate a localization or a slot growing after hydration.
  const pressure = await page.addStyleTag({
    content: '.VPNavBarMenu .nav-entry:first-child { min-width: 100vw }'
  })
  await expect(extra).toBeVisible()
  await expect(guide).toBeHidden()
  await extra.click()
  await expect(bar.getByRole('link', { name: 'Getting Started' })).toBeVisible()
  await expect(bar.getByRole('switch')).toBeVisible()
  await page.keyboard.press('Escape')
  await pressure.evaluate((style) => style.parentNode?.removeChild(style))
  await expect(extra).toBeHidden()
  await expect(guide).toBeVisible()
})

test('enlarged mobile menu labels and social icons remain inside a narrow drawer', async ({
  page
}) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await gotoHydrated(page, '/guide/introduction')
  await page.addStyleTag({ content: 'html { font-size: 200% }' })
  await page.locator('.VPNavBarHamburger').click()
  const screen = page.locator('.VPNavScreen')
  await screen.getByRole('button', { name: 'Guide' }).click()
  const entry = screen.locator('.VPNavScreenMenuGroupLink').first()
  await entry.evaluate((link) => {
    link.textContent = 'VeryLongUnbrokenLocalizedTitle'.repeat(3)
  })
  const social = screen.locator('.VPSocialLinks')
  await social.evaluate((row) => {
    const icon = row.querySelector('a')!
    for (let i = 0; i < 10; i++) row.append(icon.cloneNode(true))
  })
  expect(
    await entry.evaluate((link) => parseFloat(getComputedStyle(link).fontSize))
  ).toBeGreaterThan(20)
  expect(await screen.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0)
  expect(
    await social.evaluate(
      (el) => el.firstElementChild!.getBoundingClientRect().left
    )
  ).toBeGreaterThanOrEqual(0)
  await expect(screen.getByRole('switch', { name: 'Appearance' })).toBeVisible()
})
