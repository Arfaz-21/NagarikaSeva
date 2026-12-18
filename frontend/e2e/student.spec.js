import { backendPython } from '../backend-python.js'
import { test, expect } from '@playwright/test'
import { execFileSync } from 'node:child_process'

test('register, upload, compare, sign out and recover saved documents', async ({
  page,
}) => {
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const button = (name) => page.getByRole('button', { name, exact: true })
  const username = 'demo' + Date.now()
  async function credentials() {
    await page.locator('[name=username]').fill(username)
    await page.locator('[name=password]').fill('synthetic-test-pass')
  }
  await page.goto('/scholarship/workspace')
  await button('Create account').click()
  await credentials()
  await button('Register').click()
  await button('Document vault').click()
  async function upload(kind, name) {
    const buffer = execFileSync(
      backendPython,
      [
        '-c',
        "from benchmark_scholar import CASES,sample; import sys; sys.stdout.buffer.write(sample(CASES[sys.argv[1]][0].replace('Mira Sample',sys.argv[2]),False))",
        kind,
        name,
      ],
      { cwd: '../backend' },
    )
    await page.getByRole('article', { name: kind === 'Identity' ? 'Aadhaar Card' : 'Income & Caste Certificate' }).getByRole('button', { name: 'Upload', exact: true }).click()
    await page
      .locator('input[type=file]')
      .setInputFiles({ name: 'sample.png', mimeType: 'image/png', buffer })
    await expect(page.getByAltText('File preview')).toBeVisible()
    await expect(button('Upload and review')).toBeDisabled()
    await page.getByLabel(/I consent to encrypted/).check()
    await button('Upload and review').click()
    await expect(button('Confirm & Save')).toBeVisible()
  }
  await upload('Identity', 'Mira Sample')
  await expect(button('Document vault')).toHaveAttribute('aria-current', 'page')
  await expect(button('Back to documents')).toBeVisible()
  await expect(button('Scholarships')).toBeVisible()
  await page.screenshot({
    path: test.info().outputPath('document-review.png'),
    animations: 'disabled',
  })
  await page.getByLabel(/I checked the document/).check()
  await button('Confirm & Save').click()
  await button('Document vault').click()
  await upload('Income', 'Tara Sample')
  await expect(page.getByText('Student name differs')).toBeVisible()
  await button('Sign out').click()
  await credentials()
  await button('Sign in').click()
  await button('Document vault').click()
  await expect(page.getByText('Student name differs')).toBeVisible()
  expect(errors).toEqual([])
})

test('one combined certificate reads its own RD and recalculates dates', async ({
  page,
}) => {
  const button = (name) => page.getByRole('button', { name, exact: true })
  await page.goto('/scholarship/workspace')
  await button('Create account').click()
  await page.locator('[name=username]').fill('combo' + Date.now())
  await page.locator('[name=password]').fill('synthetic-test-pass')
  await button('Register').click()
  await button('Document vault').click()
  const buffer = execFileSync(backendPython, [
    '-c',
    "import sys,pymupdf; d=pymupdf.open(); d.new_page().insert_text((40,60),'INCOME AND CASTE CERTIFICATE\\nStudent name: Maya Example\\nCertificate No: RD0012345678901\\nCategory: II-B\\nAnnual income: 85000\\nIssue date: 03/04/2024'); sys.stdout.buffer.write(d.tobytes())",
  ])
  await page.getByText('Other documents or automatic detection').click()
  await button('Choose document').click()
  await page
    .locator('input[type=file]')
    .setInputFiles({ name: 'random.pdf', mimeType: 'application/pdf', buffer })
  await page.getByLabel(/I consent to encrypted/).check()
  await button('Upload and review').click()
  await expect(page.getByText('Read using PDF text')).toBeVisible()
  await expect(page.getByLabel(/Certificate \/ RD number/)).toHaveValue(
    'RD0012345678901',
  )
  const expires = page.getByLabel(/Expiry date/)
  await expect(expires).toHaveValue('2029-04-02')
  await page.getByLabel('Issue date', { exact: true }).fill('2025-05-10')
  await expect(expires).toHaveValue('2030-05-09')
  await page.getByLabel('Category', { exact: true }).fill('ST')
  await expect(expires).toHaveValue('')
  await page.getByLabel('Category', { exact: true }).fill('II-B')
  await page.getByLabel(/I checked the document/).check()
  await button('Confirm & Save').click()
  await expect(page.getByText('Valid · 9 May 2030')).toBeVisible()
  await expect(page.getByText('Reminder starts 9 Apr 2030')).toBeVisible()
})

test('income reminders survive sign-in and clear after renewal', async ({
  page,
}) => {
  const button = (name) => page.getByRole('button', { name, exact: true })
  const alerts = page.getByRole('button', { name: /^Alerts/ })
  const username = 'renewal' + Date.now()
  async function sign(register) {
    if (register) await button('Create account').click()
    await page.locator('[name=username]').fill(username)
    await page.locator('[name=password]').fill('synthetic-renewal-pass')
    const snap = page.waitForResponse(
      (r) => r.url().includes('/ease/snapshot') && r.ok(),
    )
    await button(register ? 'Register' : 'Sign in').click()
    return (await (await snap).json()).today
  }
  await page.goto('/scholarship/workspace')
  const today = await sign(true)
  await button('Document vault').click()
  const dateAfter = (days) =>
    new Date(Date.parse(today) + days * 86400000).toISOString().slice(0, 10)
  const dateField = page.getByLabel(/Expiry date/)
  async function upload(days) {
    const expires = dateAfter(days)
    const buffer = execFileSync(backendPython, [
      '-B',
      '-c',
      "import sys,pymupdf; d=pymupdf.open(); d.new_page().insert_text((40,60),'INCOME AND CASTE CERTIFICATE\\nStudent name: Maya Example\\nCategory: SC\\nAnnual income: 85000\\nIssue date: 03/04/2024\\nValid until: '+sys.argv[1]); sys.stdout.buffer.write(d.tobytes())",
      expires.split('-').reverse().join('/'),
    ])
    await page
      .locator('input[type=file]')
      .setInputFiles({
        name: 'synthetic.pdf',
        mimeType: 'application/pdf',
        buffer,
      })
    await page.getByLabel(/I consent to encrypted/).check()
    if (days > 30) page.once('dialog', (d) => d.accept())
    await button(days > 30 ? 'Replace and review' : 'Upload and review').click()
    await expect(dateField).toHaveValue(expires)
    await expect(page.getByLabel('Category', { exact: true })).toHaveValue('SC')
  }
  const confirm = async () => {
    await page.getByLabel(/I checked the document/).check()
    await button('Confirm & Save').click()
    await expect(page.getByRole('heading', { name: 'Upload Your Documents' })).toBeVisible()
  }
  await page.getByRole('article', { name: 'Income & Caste Certificate' }).getByRole('button', { name: 'Upload', exact: true }).click()
  await upload(12)
  await expect(page.getByText(/renewal window has started/)).toBeVisible()
  await confirm()
  await expect(page.getByText(/Income · Expires in 12 days/)).toBeVisible()
  await button('Sign out').click()
  await sign(false)
  await button('Scholarships').click()
  await expect(
    page.getByText('Income proof · Expires in 12 days'),
  ).toBeVisible()
  await page.getByRole('link', { name: 'View certificate guide' }).click()
  await expect(page).toHaveURL(/certificates\?doc=Income%20Certificate/)
  await expect(page.getByRole('button', { name: 'Close certificate popup' })).toBeVisible()
  await button('Close certificate popup').click()
  const reminder = page.getByRole('link', { name: /Income Certificate - Expiring soon/ })
  await expect(reminder).toContainText(dateAfter(12))
  await expect(page.getByText(/Caste Certificate - Expiring/)).toHaveCount(0)
  await expect(button('Add Certificate')).toHaveCount(0)
  await reminder.click()
  await expect(button('Close certificate popup')).toBeVisible()
  await button('Close certificate popup').click()
  await page.getByRole('link', { name: 'Open ScholarEase' }).click()
  await button('Scholarships').click()
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.screenshot({
    path: test.info().outputPath('renewals.png'),
    fullPage: true,
    animations: 'disabled',
  })
  await alerts.click()
  await button('Review date').click()
  await expect(dateField).toHaveValue(dateAfter(12))
  await dateField.fill(dateAfter(-1))
  await confirm()
  await page.setViewportSize({ width: 375, height: 812 })
  await alerts.click()
  await expect(
    page.getByText('Income proof · Expired', { exact: true }),
  ).toBeVisible()
  await expect(page.getByText(/Caste proof remains valid/)).toBeVisible()
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.screenshot({
    path: test.info().outputPath('alert-phone.png'),
    fullPage: true,
    animations: 'disabled',
  })
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true)
  await button('Upload replacement').click()
  await expect(page.getByRole('strong').filter({ hasText: 'Income & Caste Certificate' })).toBeVisible()
  await upload(100)
  await confirm()
  await expect(page.getByText(/Income · Valid/)).toBeVisible()
  await expect(page.getByText(/Reminder starts/)).toBeVisible()
  await alerts.click()
  await expect(page.getByText('Notifications')).toBeVisible()
  await expect(page.getByText('Certificate reminders')).toHaveCount(0)
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.locator('a[href="/certificates"]').first().click()
  await expect(page.getByText(dateAfter(100), { exact: true })).toBeVisible()
  await expect(page.getByText(/ScholarEase certificate reminders/)).toHaveCount(0)
  await page.getByRole('link', { name: 'Open ScholarEase' }).click()
  await button('Sign out').click()
  await page.locator('a[href="/certificates"]').first().click()
  await expect(page.getByText(/Sign in to ScholarEase to see/)).toBeVisible()
  await expect(page.getByText(dateAfter(100), { exact: true })).toHaveCount(0)
})
