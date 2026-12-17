import { test, expect } from './fixtures/auth';

test('task list page renders', async ({ page }) => {
  await page.goto('/task-list');
  await expect(page.locator('[data-testid="task-list-page"]')).toBeVisible();
});

test('create task page renders', async ({ page }) => {
  await page.goto('/create-task');
  await expect(page.locator('[data-testid="create-task-page"]')).toBeVisible();
});

test('task detail page renders', async ({ page }) => {
  await page.goto('/task-detail');
  await expect(page.locator('[data-testid="task-detail-page"]')).toBeVisible();
});
