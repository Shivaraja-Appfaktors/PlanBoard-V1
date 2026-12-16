import { test, expect } from './fixtures/auth';

test('plan-sharing page renders heading and share form', async ({ page }) => {
  await page.goto('/plan-sharing');
  await expect(page.getByTestId('plan-sharing-heading')).toBeVisible();
  await expect(page.getByRole('button', { name: /share plan/i })).toBeVisible();
});

test('discussion-thread page renders heading and comment section', async ({ page }) => {
  await page.goto('/discussion-thread');
  await expect(page.getByTestId('discussion-thread-heading')).toBeVisible();
  await expect(page.getByTestId('comments-section')).toBeVisible();
});
