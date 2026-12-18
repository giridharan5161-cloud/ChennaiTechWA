// F03-H1: User configures webhook for instance
import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test.describe('F03 User configures webhook for instance', () => {
  test.beforeEach(async ({ page }) => {
    page.on('console', (msg) => {
      if (msg.type() === 'error') throw new Error(`console error: ${msg.text()}`)
    })
    page.on('response', (res) => {
      if (res.status() >= 500) throw new Error(`${res.status()} on ${res.url()}`)
    })
  })

  test('F03-H1 happy path: configure webhook', async ({ page }) => {
    await page.goto('/auth/login')
    await page.getByLabel('Email').fill(process.env.E2E_EMAIL || 'admin@example.com')
    await page.getByLabel('Password').fill(process.env.E2E_PASSWORD || '')
    await page.getByRole('button', { name: /Sign in/i }).click()

    await page.goto('/dashboard/instances/inst-1')

    // Configure webhook on overview
    await page.getByLabel('Webhook URL').fill('https://example.com/webhook')
    await page.getByRole('combobox', { name: /Webhook Type/i }).click()
    await page.getByRole('option', { name: /HTTP POST/i }).click()
    await page.getByRole('combobox', { name: /Message Marking/i }).click()
    await page.getByRole('option', { name: /Keep as unread/i }).click()

    // Save
    await page.getByRole('button', { name: /Save Changes/i }).click()

    // Verify saved message
    await expect(
      page.getByText('Changes saved successfully'),
    ).toBeVisible({ timeout: 3000 })
  })

  test('F03-E1 invalid webhook URL', async ({ page }) => {
    await page.goto('/auth/login')
    await page.getByLabel('Email').fill(process.env.E2E_EMAIL || 'admin@example.com')
    await page.getByLabel('Password').fill(process.env.E2E_PASSWORD || '')
    await page.getByRole('button', { name: /Sign in/i }).click()

    await page.goto('/dashboard/instances/inst-1')
    await page.getByLabel('Webhook URL').fill('not-a-valid-url')
    await page.getByRole('button', { name: /Save Changes/i }).click()
    await expect(
      page.getByText('Invalid URL format'),
    ).toBeVisible({ timeout: 3000 })
  })

  test('F03-H1 a11y: no violations', async ({ page }) => {
    await page.goto('/dashboard/instances/inst-1')
    const a11y = await new AxeBuilder({ page }).analyze()
    expect(a11y.violations).toEqual([])
  })
})
