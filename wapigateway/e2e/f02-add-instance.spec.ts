// F02-H1: Existing user adds another instance
import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test.describe('F02 Existing user adds another instance', () => {
  test.beforeEach(async ({ page }) => {
    page.on('console', (msg) => {
      if (msg.type() === 'error') throw new Error(`console error: ${msg.text()}`)
    })
    page.on('response', (res) => {
      if (res.status() >= 500) throw new Error(`${res.status()} on ${res.url()}`)
    })
  })

  test('F02-H1 happy path: create second instance', async ({ page }) => {
    // 1. Login and go to instances page
    await page.goto('/auth/login')
    await page.getByLabel('Email').fill(process.env.E2E_EMAIL || 'admin@example.com')
    await page.getByLabel('Password').fill(process.env.E2E_PASSWORD || '')
    await page.getByRole('button', { name: /Sign in/i }).click()
    await page.goto('/dashboard/instances')

    // 2. Click Create Instance
    await page.getByRole('button', { name: /Create Instance/i }).click()

    // 3. Fill name and tariff
    await page.getByLabel('Instance name').fill('Support Bot Two')
    await page.getByRole('combobox', { name: /Tariff plan/i }).click()
    await page.getByRole('option', { name: /Unlimited/i }).click()

    // 4. Submit
    await page.getByRole('dialog').getByRole('button', { name: /Create Instance/i }).click()

    // 5. Verify new instance appears with Disconnected status
    const row = page.getByRole('row', { name: /Support Bot Two/i })
    await expect(row).toBeVisible({ timeout: 5000 })
    await expect(row.getByText(/Disconnected/i)).toBeVisible({ timeout: 5000 })
  })

  test('F02-H1 a11y: no violations', async ({ page }) => {
    await page.goto('/dashboard/instances')
    const a11y = await new AxeBuilder({ page }).analyze()
    expect(a11y.violations).toEqual([])
  })
})
