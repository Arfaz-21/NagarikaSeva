import { backendPython } from '../backend-python.js'
import { test, expect } from '@playwright/test'
import { execFileSync } from 'node:child_process'

test('confirmed certificate to editable draft and private preview', async ({
  page,
}) => {
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  const button = (name) => page.getByRole('button', { name, exact: true })
  const text = (name) => page.getByRole('textbox', { name, exact: true })
  const step = () => button('Step 4 Autofill').click()
  const name = 'draft' + Date.now()
  const sign = async (register) => {
    if (register) await button('Create account').click()
    await page.locator('[name=username]').fill(name)
    await page.locator('[name=password]').fill('synthetic-draft-test')
    await button(register ? 'Register' : 'Sign in').click()
  }
  async function open() {
    await button('All scholarships').click()
    await page
      .locator('article')
      .filter({ hasText: 'PM-USP CSSS · Fresh' })
      .getByText('Check eligibility')
      .click()
    await step()
  }
  async function capture(file) {
    await page.mouse.move(1, 1)
    await page.evaluate(() => window.scrollTo(0, 0))
    await page.screenshot({
      path: test.info().outputPath(file),
      fullPage: true,
      animations: 'disabled',
    })
  }
  await page.setViewportSize({ width: 1440, height: 960 })
  await page.goto('/scholarship/workspace')
  await sign(true)
  const buffer = execFileSync(backendPython, [
    '-B',
    '-c',
    "import sys,pymupdf;d=pymupdf.open();d.new_page().insert_text((40,60),'INCOME AND CASTE CERTIFICATE\\nStudent name: Maya Example\\nCertificate No: RD0012345678901\\nCategory: II-B\\nAnnual income: 85000\\nIssue date: 03/04/2024');sys.stdout.buffer.write(d.tobytes())",
  ])
  await page
    .getByRole('combobox', { name: /Document type/ })
    .selectOption('Income')
  await page
    .locator('input[type=file]')
    .setInputFiles({ name: 'test.pdf', mimeType: 'application/pdf', buffer })
  await page.getByLabel(/I consent to encrypted/).check()
  await button('Upload and review').click()
  await expect(page.getByLabel(/Certificate \/ RD number/)).toHaveValue(
    'RD0012345678901',
  )
  await open()
  await expect(text('Applicant name')).toHaveValue('')
  await expect(button('Preview saved form')).toBeDisabled()
  await button('Document vault').click()
  await button('Review').click()
  await page.getByLabel(/I checked the document/).check()
  await button('Confirm and save').click()
  await step()
  const applicant = text('Applicant name')
  const institution = text('Institution name')
  await expect(applicant).toHaveValue('Maya Example')
  await expect(
    page.getByRole('spinbutton', { name: 'Annual income' }),
  ).toHaveValue('85000')
  await expect(
    page.getByText(/Income and caste · RD0012345678901/),
  ).toBeVisible()
  await expect(institution).toHaveValue('')
  await button('Dismiss').click()
  await capture('autofill.png')
  await institution.fill('Example College')
  await page
    .getByRole('checkbox', { name: /Also save institution name/ })
    .check()
  await button('Save and validate').click()
  await expect(button('Preview saved form')).toBeEnabled()
  await applicant.fill('Maya Draft')
  await expect(button('Preview saved form')).toBeDisabled()
  page.once('dialog', (d) => d.dismiss())
  await button('Profile').click()
  await expect(applicant).toHaveValue('Maya Draft')
  await button('Save and validate').click()
  await expect(page.getByText(/Draft saved. Resolve/)).toBeVisible()
  await button('Sign out').click()
  await sign(false)
  await open()
  await expect(applicant).toHaveValue('Maya Draft')
  await expect(institution).toHaveValue('Example College')
  await expect(page.getByText(/Profile value · Maya Example/)).toBeVisible()
  await button('Restore Applicant name').click()
  await expect(applicant).toHaveValue('Maya Example')
  await button('Save and validate').click()
  await expect(button('Preview saved form')).toBeEnabled()
  await page.setViewportSize({ width: 375, height: 812 })
  await button('All fields').click()
  await expect(text('Aadhaar / ID (last four)')).toHaveAttribute(
    'maxlength',
    '4',
  )
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true)
  await button('Draft').click()
  await button('Preview saved form').click()
  await expect(page.getByText('Example College', { exact: true })).toBeVisible()
  await expect(page.getByText('₹85,000', { exact: true })).toBeVisible()
  await expect(button('Print or save PDF')).toBeVisible()
  await button('Dismiss').click()
  await capture('phone-preview.png')
  await page.emulateMedia({ media: 'print' })
  await expect(page.getByText('Application preview')).toBeVisible()
  await expect(button('Sign out')).toBeHidden()
  await expect(button('Print or save PDF')).toBeHidden()
  await expect(page.getByText('Maya Example', { exact: true })).toBeVisible()
  await page.emulateMedia({ media: 'screen' })
  await button('Edit draft').click()
  await button('Edit profile').click()
  await expect(
    page.getByLabel('Current institution', { exact: true }),
  ).toHaveValue('Example College')
  await button('Back to draft').click()
  await expect(applicant).toHaveValue('Maya Example')
  expect(errors).toEqual([])
})
