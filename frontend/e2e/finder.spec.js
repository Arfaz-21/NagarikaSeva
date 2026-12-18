import { test, expect } from '@playwright/test'
const button = (page, name) => page.getByRole('button', { name, exact: true })
async function wizard(page) {
  await page.goto('/scholarship')
  const username = 'finder' + Date.now()
  await button(page, 'Create account').click()
  await page.locator('[name=username]').fill(username)
  await page.locator('[name=password]').fill('grade-sample-password')
  await button(page, 'Register').click()
  await button(page, 'Compare scholarships').click()
  await page.getByRole('button', { name: /UG Undergraduate/ }).click()
  await page
    .getByRole('combobox', { name: 'Course' })
    .selectOption({ label: 'B.Tech / BE' })
  await page.getByRole('combobox', { name: 'Study year' }).selectOption('1')
  await expect(button(page, 'View matches now')).toBeVisible()
  await page.screenshot({
    path: test.info().outputPath('education.png'),
    fullPage: true,
  })
  await button(page, 'Continue').click()
  await button(page, 'Up to ₹1 lakh').click()
  await expect(button(page, 'View matches now')).toBeVisible()
  await button(page, 'Continue').click()
  await button(page, 'Category II-A').click()
  await button(page, 'Find scholarships').click()
  await expect(
    page.getByText('SSP · Backward classes fee reimbursement', { exact: true }),
  ).toBeVisible()
  return username
}
test('student registers, compares, imports without exact income and resumes after login', async ({
  page,
}) => {
  const names = []
  page.on('pageerror', (error) => names.push(error.message))
  const name = await wizard(page)
  await page.screenshot({ path: test.info().outputPath('results.png') })
  const boxes = page.getByRole('checkbox')
  await boxes.nth(0).check()
  await boxes.nth(1).check()
  await button(page, 'Compare (2/3)').click()
  await expect(page.getByText('Compare your shortlist')).toBeVisible()
  await button(page, 'Hide comparison (2/3)').click()
  await button(page, 'National').click()
  const card = page
    .locator('article')
    .filter({ hasText: 'AICTE Pragati · Technical degree' })
  await expect(card.getByText('Documents to prepare')).toBeVisible()
  await card.getByText('View details').click()
  await expect(page.getByText(/Student window/)).toBeVisible()
  const first = page.waitForEvent('popup')
  await button(page, 'Apply now').click()
  page = await first
  await page.waitForURL(/apply\/pragati-2026-degree$/)
  const url = page.url()
  expect(url).toMatch(/apply\/pragati-2026-degree$/)

  async function login(register) {
    if (register) await button(page, 'Create account').click()
    await page.locator('[name=username]').fill(name)
    await page.locator('[name=password]').fill('grade-sample-password')
    await button(page, register ? 'Register' : 'Sign in').click()
    await expect(page.getByText(/Continue with AICTE Pragati/)).toBeVisible()
  }
  await expect(page.getByText(/Continue with AICTE Pragati/)).toBeVisible()
  await button(page, 'Confirm and save').click()
  await expect(page.getByText(/Saved. Check your updated/)).toBeVisible()
  await button(page, 'Profile').click()
  await expect(
    page.getByRole('combobox', { name: 'Study level', exact: true }),
  ).toHaveValue('UG')
  await expect(page.getByLabel('Category', { exact: true })).toHaveValue('II-A')
  await expect(page.getByLabel(/Income.*annual/).first()).toHaveValue('')
  await button(page, 'Document vault').click()
  await expect(
    page.getByRole('heading', { name: 'Upload Your Documents' }),
  ).toBeVisible()
  await expect(button(page, 'Document vault')).toHaveAttribute(
    'aria-current',
    'page',
  )
  await page.screenshot({ path: test.info().outputPath('vault-desktop.png') })
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(
    page.getByRole('button', { name: /Return to AICTE Pragati/ }),
  ).toBeVisible()
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true)
  await page.screenshot({
    path: test.info().outputPath('vault-mobile.png'),
    animations: 'disabled',
  })
  await button(page, 'Back to results').click()
  await expect(button(page, 'National')).toHaveAttribute('aria-pressed', 'true')
  await expect(button(page, 'Compare (2/3)')).toBeVisible()
  await expect(button(page, 'UG · Edit')).toBeVisible()
  await expect(button(page, 'II-A · Edit')).toBeVisible()
  await expect(button(page, 'Up to ₹1 lakh · Edit')).toBeVisible()
  await expect(button(page, 'My workspace')).toBeVisible()
  const second = page.waitForEvent('popup')
  await page
    .locator('article')
    .filter({ hasText: 'AICTE Pragati' })
    .getByText('Apply now')
    .click()
  page = await second
  await expect(
    page.getByRole('heading', { name: /^AICTE Pragati/ }),
  ).toBeVisible()
  await button(page, 'Continue without importing').click()
  await page.setViewportSize({ width: 1440, height: 960 })
  await page.screenshot({
    path: test.info().outputPath('workspace.png'),
    animations: 'disabled',
  })
  await button(page, 'Sign out').click()
  await login(false)
  await button(page, 'Continue without importing').click()
  await button(page, 'Scholarships').click()
  await expect(page.getByText(/Vidyasiri/).first()).toBeVisible()
  expect(names).toEqual([])
})
test('mobile edits, state preparation, no matches and back navigation', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await wizard(page)
  await page.screenshot({ path: test.info().outputPath('results.png') })
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true)
  await page
    .locator('article')
    .filter({ hasText: 'Vidyasiri' })
    .getByText('View details')
    .click()
  const popup = page.waitForEvent('popup')
  await button(page, 'Prepare documents').click()
  page = await popup
  await button(page, 'Back to results').click()
  await button(page, 'UG · Edit').click()
  await page.getByRole('button', { name: /School Up to/ }).click()
  await button(page, 'Continue').click()
  await button(page, 'Continue').click()
  await button(page, 'Find scholarships').click()
  await expect(page.getByText(/No matches in this catalogue/)).toBeVisible()
  await button(page, 'See all listings').click()
  await expect(page.getByText(/SSP · ST/).first()).toBeVisible()
  await button(page, 'Start over').click()
  await expect(button(page, 'Continue')).toBeDisabled()
})

test('sign in first, screen the full catalogue, edit answers and clear the filter', async ({
  page,
}) => {
  await page.goto('/scholarship')
  await expect(button(page, 'Sign in')).toBeVisible()
  await expect(button(page, 'Browse all schemes')).toHaveCount(0)
  await button(page, 'Create account').click()
  await page.locator('[name=username]').fill('screen' + Date.now())
  await page.locator('[name=password]').fill('synthetic-screening')
  await button(page, 'Register').click()
  const cards = page.locator('.ease article')
  await expect(cards).toHaveCount(14)
  await page.setViewportSize({ width: 390, height: 844 })
  await button(page, 'Check my eligibility').click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Study level').selectOption('UG')
  await dialog.getByLabel('Current study year').fill('1')
  await dialog.getByLabel('Annual family income').fill('80000')
  await dialog.getByLabel('Category', { exact: true }).fill('II-A')
  await dialog
    .getByLabel('Are you domiciled in Karnataka?')
    .selectOption('true')
  await dialog.getByText('Scholarship-specific questions (optional)').click()
  const fresh = dialog
    .locator('details')
    .filter({
      has: page.locator('summary', { hasText: 'PM-USP CSSS · Fresh' }),
    })
    .last()
  await fresh.locator('summary').click()
  await expect(fresh.locator('select')).toHaveCount(4)
  for (const select of await fresh.locator('select').all())
    await select.selectOption('true')
  await button(page, 'Save and show results').click()
  await expect(dialog).toHaveCount(0)
  await expect(cards).toHaveCount(1)
  await expect(cards).toContainText(['PM-USP CSSS · Fresh'])
  await expect(
    page.getByRole('button', { name: /Potentially eligible / }),
  ).toHaveAttribute('aria-pressed', 'true')
  await button(page, 'Applications').click()
  await expect(page.getByText(/Your drafts and applied/)).toBeVisible()
  await button(page, 'Scholarships').click()
  await button(page, 'Edit eligibility').click()
  await dialog.getByText(/Review or edit saved/).click()
  await expect(dialog.getByLabel('Annual family income')).toHaveValue('80000')
  await dialog.getByLabel('Annual family income').fill('500000')
  await button(page, 'Save and show results').click()
  await page.getByRole('button', { name: /^Not eligible / }).click()
  const csss = cards.filter({ hasText: 'PM-USP CSSS · Fresh' })
  await csss.getByText('Why am I not eligible?').click()
  await expect(csss.getByText(/Annual family income/)).toBeVisible()
  await button(page, 'Clear filter').click()
  await expect(cards).toHaveCount(14)
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true)
})
