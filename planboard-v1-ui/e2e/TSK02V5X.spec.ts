import { test, expect } from './fixtures/auth';

test('Create Plan page renders at /create-plan', async ({ page, baseURL }) => {
  await page.goto(`${baseURL}/create-plan`);
  await expect(page.getByTestId('create-plan-page')).toBeVisible();
  await expect(page.getByTestId('plan-name-input')).toBeVisible();
  await expect(page.getByTestId('submit-create-plan')).toBeVisible();
});

test('Edit Plan page renders at /edit-plan', async ({ page, baseURL }) => {
  await page.goto(`${baseURL}/edit-plan`);
  await expect(page.getByTestId('edit-plan-page')).toBeVisible();
});
