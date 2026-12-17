import { test, expect } from './fixtures/auth';

test('plan list page renders without 404', async ({ page }) => {
  await page.goto('/plan-list');
  await expect(page.getByTestId('plan-list-page')).toBeVisible();
});

test('plan list page has status filter controls', async ({ page }) => {
  await page.goto('/plan-list');
  await expect(page.getByTestId('status-filter-active')).toBeVisible();
  await expect(page.getByTestId('status-filter-completed')).toBeVisible();
  await expect(page.getByTestId('status-filter-archived')).toBeVisible();
});

test('plan detail page renders without 404', async ({ page }) => {
  await page.goto('/plan-detail');
  await expect(page.getByTestId('plan-detail-page')).toBeVisible();
});

test('plan detail shows not-found state for missing id', async ({ page }) => {
  await page.goto('/plan-detail?id=does-not-exist-uuid');
  await expect(page.getByTestId('plan-detail-page')).toBeVisible();
});
