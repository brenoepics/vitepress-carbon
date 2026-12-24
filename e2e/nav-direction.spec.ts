import { expect, gotoHydrated, test } from './fixtures'

test('the appearance control mirrors its position and keeps its name in RTL', async ({
  page
}) => {
  await gotoHydrated(page, '/guide/components')
  await page.locator('html').evaluate((html) => {
    html.setAttribute('dir', 'rtl')
  })
  const toggle = page
    .locator('.VPNavBarAppearance')
    .getByRole('switch', { name: 'Appearance' })
  const thumb = toggle.locator('.check')
  const side = () =>
    thumb.evaluate((el) => {
      const box = el.getBoundingClientRect()
      const track = el.parentElement!.getBoundingClientRect()
      return box.x + box.width / 2 < track.x + track.width / 2
        ? 'left'
        : 'right'
    })
  const original = await toggle.getAttribute('aria-checked')
  await expect.poll(side).toBe(original === 'true' ? 'left' : 'right')
  await toggle.click()
  await expect(toggle).toHaveAttribute(
    'aria-checked',
    original === 'true' ? 'false' : 'true'
  )
  await expect.poll(side).toBe(original === 'true' ? 'right' : 'left')
})
