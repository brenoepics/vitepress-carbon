import { readFile } from 'node:fs/promises'
import { expect, gotoHydrated, test } from './fixtures'

test('opens a clean document and builds a CLI command without a key', async ({
  page,
  context
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await gotoHydrated(page, '/')
  await page
    .locator('.VPNavBar')
    .getByRole('link', { name: 'Generate docs' })
    .first()
    .click()
  await expect(page).toHaveURL(/\/generate$/)
  const form = page.getByRole('region', { name: 'Documentation generator' })
  await expect(form).toBeVisible()
  await expect(page.locator('script[src*="googletagmanager"]')).toHaveCount(0)
  await form.getByRole('button', { name: 'Local CLI' }).click()
  await form
    .getByLabel('GitHub repository')
    .fill('https://github.com/user/example.git/')
  await form.getByLabel('Provider').selectOption('anthropic')
  await form.getByLabel('Model').fill('claude-example')
  await expect(form).toContainText('ANTHROPIC_API_KEY')
  await form.getByText('Copy command').click()
  await expect(form.getByRole('status')).toHaveText('Copied')
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    'pnpm dlx vpcar generate https://github.com/user/example --provider anthropic --model claude-example'
  )
  await form.getByLabel('Model').fill('model && echo test')
  await expect(form.getByText('Copy command')).toHaveCount(0)
  await form
    .getByLabel('GitHub repository')
    .fill('https://github.com/user/example/issues/1')
  await expect(form.getByLabel('GitHub repository')).toHaveAttribute(
    'aria-invalid',
    'true'
  )
})

test('drafts a downloadable project without persisting the provider key', async ({
  page
}) => {
  const secret = 'test-only-credential'
  await page.route(
    'https://api.github.com/repos/user/example**',
    async (route) => {
      const request = route.request()
      expect(JSON.stringify(request.headers())).not.toContain(secret)
      const path = new URL(request.url()).pathname
      if (path.endsWith('/readme')) return route.fulfill({ body: '# Example' })
      return route.fulfill({
        json: path.endsWith('/contents') ? [] : { private: false }
      })
    }
  )
  await page.route('https://api.openai.com/**', async (route) => {
    expect(route.request().headers()['authorization']).toBe('Bearer ' + secret)
    const section = [{ heading: 'Example', text: 'From the test repository.' }]
    const content = JSON.stringify({
      overview: section,
      gettingStarted: section,
      reference: section
    })
    await route.fulfill({ json: { choices: [{ message: { content } }] } })
  })
  await gotoHydrated(page, '/generate')
  await page
    .getByLabel('GitHub repository')
    .fill('https://github.com/user/example')
  const key = page.getByLabel('OpenAI API key')
  await key.fill(secret)
  await page.getByRole('button', { name: 'Generate docs', exact: true }).click()
  await expect(key).toHaveValue('')
  const link = page.getByRole('link', { name: 'Download example-docs.zip' })
  await expect(link).toBeVisible()
  const pending = page.waitForEvent('download')
  await link.click()
  const download = await pending
  const bytes = await readFile(await download.path())
  expect(bytes.toString('utf8')).toContain('pnpm-workspace.yaml')
  expect(bytes.toString('utf8')).toContain('docs/.vitepress/config.mts')
  expect(bytes.toString('utf8')).toContain('docs/getting-started.md')
  expect(
    await page.evaluate(() => JSON.stringify([localStorage, sessionStorage]))
  ).not.toContain(secret)
  await page.getByLabel('Provider').selectOption('gemini')
  await expect(link).toHaveCount(0)
})

test('can cancel pending requests and recover from an error', async ({
  page
}) => {
  await page.route('https://api.github.com/repos/user/example', (route) =>
    route.fulfill({ status: 404 })
  )
  await gotoHydrated(page, '/generate')
  await page
    .getByLabel('GitHub repository')
    .fill('https://github.com/user/example')
  const key = page.getByLabel('OpenAI API key')
  const submit = page.getByRole('button', {
    name: 'Generate docs',
    exact: true
  })
  await key.fill('test-only-credential')
  await submit.click()
  await expect(page.getByRole('alert')).toContainText('Repository not found')
  await page.route('https://api.github.com/repos/user/example', () => {})
  await key.fill('test-only-credential')
  await submit.click()
  await page.getByRole('button', { name: 'Cancel' }).click()
  await expect(page.getByRole('alert')).toContainText('cancelled')
  await expect(submit).toBeEnabled()
})
