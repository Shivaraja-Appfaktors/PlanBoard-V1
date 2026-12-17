import { test, expect } from './fixtures/auth';

test('Milestone Timeline renders at /milestone-timeline', async ({ page }) => {
  await page.goto('/milestone-timeline');
  await expect(page.getByTestId('milestone-timeline-page')).toBeVisible();
});

test('Define Milestone renders at /define-milestone', async ({ page }) => {
  await page.goto('/define-milestone');
  await expect(page.getByTestId('define-milestone-page')).toBeVisible();
});

test('Milestone Detail renders at /milestone-detail', async ({ page }) => {
  await page.goto('/milestone-detail');
  await expect(page.getByTestId('milestone-detail-page')).toBeVisible();
});
