import { test, expect } from './fixtures/auth';

test('sign-in page renders form elements', async ({ page }) => {
  await page.goto('/sign-in');
  await expect(page.getByLabel(/email/i)).toBeVisible();
  await expect(page.getByLabel(/password/i)).toBeVisible();
  await expect(page.getByRole('button', { name: /sign.?in/i })).toBeVisible();
});

test('workspace home shows navigation drawer with area links', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'Plan' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Task' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Milestone' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Progress' })).toBeVisible();
});
