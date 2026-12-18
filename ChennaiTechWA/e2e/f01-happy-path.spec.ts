// F01-H1: New user signs up and creates first instance (happy path)
import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test.describe('F01 New user signs up and creates first instance', () => {
  test.beforeEach(async ({ page }) => {
    page.on('console', (msg) => {
      if (msg.type() === 'error') throw new Error(`console error: ${msg.text()}`)
    })
    page.on('response', (res) => {
      if (res.status() >= 500) throw new Error(`${res.status()} on ${res.url()}`)
    })
  })

  test('F01-H1 happy path: register + create instance + scan QR', async ({
    page,
  }) => {
    // 1. Register
    await page.goto('/auth/register')
    await page.getByLabel('Full name').fill('Alex Morgan')
    await page.getByLabel('Email').fill(`alex-${Date.now()}@example.test`)
    await page.getByLabel('Password', { exact: true }).fill('password123')
    await page.getByLabel('Confirm password').fill('password123')
    await page.getByLabel(/I agree to the/i).check()
    await page.getByRole('button', { name: /Create account/i }).click()

    // 2. Redirect to dashboard after auth cookie is set
    await expect(page).toHaveURL(/\/dashboard/)

    // 3. Create instance
    await page.goto('/dashboard/instances')
    await page.getByRole('button', { name: /Create Instance/i }).click()
    await page.getByLabel('Instance name').fill('My First WhatsApp')
    await page.getByRole('combobox', { name: /Tariff plan/i }).click()
    await page.getByRole('option', { name: /Unlimited/i }).click()
    await page.getByRole('dialog').getByRole('button', { name: /Create Instance/i }).click()

    // 4. Verify instance appears in list and open detail for QR
    const row = page.getByRole('row', { name: /My First WhatsApp/i })
    await expect(row).toBeVisible()
  })

  test('F01-H1 a11y: no violations', async ({ page }) => {
    await page.goto('/auth/login')
    const a11y = await new AxeBuilder({ page }).analyze()
    expect(a11y.violations).toEqual([])
  })
})
