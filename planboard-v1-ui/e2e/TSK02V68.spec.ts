import { test, expect } from '../fixtures/auth';

test('Progress Dashboard renders at /progress-dashboard', async ({ page }) => {
  await page.goto('/progress-dashboard');
  await expect(page).not.toHaveURL(/\/sign-in/);
  await expect(page.locator('[data-testid="progress-dashboard-page"]')).toBeVisible({ timeout: 10000 });
});

test('Progress Dashboard shows plan progress section', async ({ page }) => {
  await page.goto('/progress-dashboard');
  await expect(page.locator('[data-testid="progress-summary"]')).toBeVisible({ timeout: 10000 });
  await expect(page.locator('[data-testid="stat-total-plans"]')).toBeVisible();
  await expect(page.locator('[data-testid="stat-task-completion"]')).toBeVisible();
  await expect(page.locator('[data-testid="stat-milestone-completion"]')).toBeVisible();
});

test('Progress Dashboard shows overdue items highlighted', async ({ page }) => {
  await page.goto('/progress-dashboard');
  await expect(page.locator('[data-testid="overdue-items-list"], [data-testid="overdue-empty"]')).toBeVisible({ timeout: 10000 });
});

test('Progress Dashboard shows plan-not-found for unknown planId', async ({ page }) => {
  await page.goto('/progress-dashboard?planId=00000000-0000-0000-0000-000000000000');
  await expect(page.locator('[data-testid="plan-not-found"]')).toBeVisible({ timeout: 10000 });
});
