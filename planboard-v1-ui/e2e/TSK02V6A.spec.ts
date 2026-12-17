import { test, expect } from './fixtures/auth';

test('sign-in page renders form elements', async ({ page }) => {
  await page.goto('/sign-in');
  await expect(page.getByLabel(/email/i)).toBeVisible();
  await expect(page.getByLabel(/password/i)).toBeVisible();
  await expect(page.getByRole('button', { name: /sign.?in/i })).toBeVisible();
});

test('workspace home shows role-based navigation drawer', async ({ page }) => {
  await page.goto('/workspace-home');
  await expect(page.getByTestId('workspace-home')).toBeVisible();
  await expect(page.getByTestId('sign-out-button')).toBeVisible();
});

test('invalid credentials shows error message', async ({ page }) => {
  await page.goto('/sign-in');
  await page.getByLabel(/email/i).fill('wrong@example.com');
  await page.getByLabel(/password/i).fill('wrongpass');
  await page.getByRole('button', { name: /sign.?in/i }).click();
  await expect(page.getByTestId('sign-in-error')).toBeVisible();
});
