import { test, expect } from '@playwright/test'

test('CSSS details on desktop and mobile', async ({ page }) => {
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const button = (name) => page.getByRole('button', { name, exact: true })
  const stepper = page.getByRole('navigation', {
    name: 'Scholarship preparation',
  })
  async function fits() {
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true)
    const workspace = page.getByRole('navigation', {
      name: 'Scholarship workspace',
    })
    expect(
      await workspace.evaluate((n) => n.scrollWidth <= n.clientWidth),
    ).toBe(true)
    expect(await stepper.evaluate((n) => n.scrollWidth <= n.clientWidth)).toBe(
      true,
    )
  }
  await page.setViewportSize({ width: 1440, height: 960 })
  await page.goto('/scholarship/workspace')
  await button('Create account').click()
  await page.locator('[name=username]').fill('steps' + Date.now())
  await page.locator('[name=password]').fill('test-passphrase-123')
  await button('Register').click()
  await button('Scholarships').click()
  const card = page
    .locator('article')
    .filter({ hasText: 'PM-USP CSSS · Fresh' })
  await card.getByText('Check eligibility').click()
  await expect(stepper).toBeVisible()
  await expect(
    page.getByRole('heading', { name: 'Your progress' }),
  ).toHaveCount(1)
  await expect(page.getByText('31 Dec 2026').first()).toBeVisible()
  await expect(page.getByText('Official FAQ')).toBeVisible()
  await expect(
    page.getByRole('complementary', { name: 'Your progress' }),
  ).toHaveCSS('position', 'sticky')
  await button('Save scholarship').click()
  await expect(button('Remove from saved')).toBeVisible()
  await button('Dismiss').click()
  await fits()
  await page.mouse.move(1, 1)
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.screenshot({
    path: test.info().outputPath('overview.png'),
    fullPage: true,
    animations: 'disabled',
  })
  await button('Check eligibility').click()
  await expect(button('Step 2 Eligibility')).toHaveAttribute(
    'aria-current',
    'step',
  )
  await expect(
    page.getByRole('heading', { name: 'Eligibility requirements' }),
  ).toBeVisible()
  const regular = page.getByRole('group', { name: /regular, recognised/ })
  const yes = regular.getByRole('button', { name: 'Yes' })
  await yes.click()
  await expect(button('Dismiss')).toBeVisible()
  await button('Dismiss').click()
  await expect(yes).toHaveAttribute('aria-pressed', 'true')
  await button('Review profile').click()
  await page
    .getByLabel(/Income.*annual/)
    .first()
    .fill('145000')
  await button('Confirm and save').click()
  await expect(button('Step 2 Eligibility')).toHaveAttribute(
    'aria-current',
    'step',
  )
  await expect(page.getByText('₹1,45,000', { exact: true })).toBeVisible()
  await button('Dismiss').click()
  await page.mouse.move(1, 1)
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.screenshot({
    path: test.info().outputPath('criteria.png'),
    fullPage: true,
    animations: 'disabled',
  })
  await button('Review documents').click()
  await expect(page.getByText('Scholarship document requirements')).toBeVisible()
  await expect(page.getByText(/100% ready/)).toHaveCount(0)
  await button('Open application form').click()
  await expect(button('Save and validate')).toBeVisible()
  await button('Step 1 Overview').click()
  await page.setViewportSize({ width: 375, height: 812 })
  await page.mouse.move(1, 1)
  await page.evaluate(() => window.scrollTo(0, 0))
  await fits()
  expect(
    await stepper.locator('button').evaluateAll((buttons) =>
      buttons.every((b) => {
        const range = document.createRange()
        range.selectNodeContents(b.lastChild)
        return range.getClientRects().length === 1
      }),
    ),
  ).toBe(true)
  await page.screenshot({
    path: test.info().outputPath('phone.png'),
    fullPage: true,
    animations: 'disabled',
  })
  await button('Step 2 Eligibility').click()
  await expect(yes).toHaveAttribute('aria-pressed', 'true')
  const year = page.getByRole('spinbutton', { name: 'Current study year' })
  await year.fill('1')
  await button('Save current study year to profile').click()
  await expect(year).toHaveCount(0)
  await expect(page.getByText('3 met', { exact: true })).toBeVisible()
  await regular.getByRole('button', { name: 'No', exact: true }).click()
  await expect(page.getByText('Criteria not met')).toBeVisible()
  await button('Needs attention (5)').click()
  await expect(
    page.getByText('Annual family income', { exact: true }),
  ).toHaveCount(0)
  await regular.getByRole('button', { name: 'Unsure' }).click()
  await expect(page.getByText('More details needed')).toBeVisible()
  await button('Show all conditions').click()
  await button('Dismiss').click()
  await page.mouse.move(1, 1)
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.screenshot({
    path: test.info().outputPath('eligibility-mobile.png'),
    animations: 'disabled',
    fullPage: true,
  })
  await yes.click()
  await expect(yes).toHaveAttribute('aria-pressed', 'true')
  const remaining = page
    .locator('.se-choices')
    .getByRole('button', { name: 'Yes', exact: true })
  for (const option of (await remaining.all()).slice(1)) {
    await option.click()
    await expect(option).toHaveAttribute('aria-pressed', 'true')
  }
  await expect(
    page.getByText('Potentially eligible', { exact: true }),
  ).toBeVisible()
  await fits()
  await button('Step 3 Documents').click()
  await button('Upload').first().click()
  await expect(button('Use camera')).toBeVisible()
  await fits()
  await button('Close upload').click()
  await expect(button('Step 3 Documents')).toHaveAttribute(
    'aria-current',
    'step',
  )
  await button('Back to scholarships').click()
  await expect(card).toBeVisible()
  expect(errors).toEqual([])
})

test('Karnataka income limits follow the saved category and study level', async ({
  page,
}) => {
  const button = (name) => page.getByRole('button', { name, exact: true })
  await page.goto('/scholarship/workspace')
  await button('Create account').click()
  await page.locator('[name=username]').fill('state' + Date.now())
  await page.locator('[name=password]').fill('test-passphrase-123')
  await button('Register').click()
  await button('Scholarships').click()
  await page
    .locator('article')
    .filter({ hasText: 'Vidyasiri' })
    .getByText('Check eligibility')
    .click()
  await button('Step 2 Eligibility').click()
  await page
    .getByRole('spinbutton', { name: 'Annual family income' })
    .fill('145000')
  await button('Save annual family income to profile').click()
  await expect(page.getByText('₹1,45,000', { exact: true })).toBeVisible()
  await expect(page.getByText(/Confirm an eligible category/)).toBeVisible()
  await page.getByRole('textbox', { name: 'Category' }).fill('2A')
  await button('Save category to profile').click()
  await expect(page.getByText(/₹45,000 above this limit/)).toBeVisible()
  await page.getByRole('combobox', { name: 'Study level' }).selectOption('UG')
  await button('Save study level to profile').click()
  await expect(page.getByText('UG', { exact: true })).toBeVisible()
  await expect(page.getByText('Criteria not met')).toBeVisible()
  await button('Review profile').click()
  await expect(
    page.getByRole('combobox', { name: 'Study level', exact: true }),
  ).toHaveValue('UG')
  await page.getByLabel('Category', { exact: true }).fill('Category I')
  await button('Confirm and save').click()
  await expect(page.getByText('Up to ₹2,50,000', { exact: true })).toBeVisible()
  await expect(page.getByText('3 met', { exact: true })).toBeVisible()
  await expect(page.getByText('More details needed')).toBeVisible()
  await expect(page.getByText('Check notice', { exact: true })).toBeVisible()
})
