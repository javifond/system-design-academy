import { expect, test } from '@playwright/test';
import { L1, lessonPath, seed, submittedState } from './helpers';
import { skipUntilWritten } from './written';

const LESSON_2 = lessonPath('capacity-and-scaling');
const unlocked = submittedState([L1]);

skipUntilWritten('capacity-and-scaling');

test('the availability calculator turns nines into downtime and composes the example path', async ({
  page,
}) => {
  await seed(page, unlocked, LESSON_2);
  const widget = page.locator('figure.av');
  await widget.scrollIntoViewIfNeeded();
  await expect(page.locator('astro-island', { has: widget })).not.toHaveAttribute('ssr', /.*/);

  const yearly = widget.locator('dd[data-period="year"]').first();
  await expect(yearly).toHaveText('8 h 46 min');
  await widget.getByRole('button', { name: '99.99%', exact: true }).click();
  await expect(yearly).toHaveText('52 min 34 s');

  const overall = widget.locator('[data-overall]');
  await expect(overall).toHaveText('99.7402%');
  await widget.getByRole('button', { name: 'More App server replicas' }).click();
  await widget.getByRole('button', { name: 'More Database replicas' }).click();
  await expect(overall).toHaveText('99.8898%');
});

test('the availability calculator never shows NaN or Infinity for odd input', async ({ page }) => {
  await seed(page, unlocked, LESSON_2);
  const widget = page.locator('figure.av');
  await widget.scrollIntoViewIfNeeded();
  await expect(page.locator('astro-island', { has: widget })).not.toHaveAttribute('ssr', /.*/);

  const target = widget.getByRole('spinbutton', { name: 'Availability, %', exact: true });
  for (const value of ['', '-5', '150', '0', '100']) {
    await target.fill(value);
    await expect(widget).not.toContainText(/NaN|Infinity/);
  }
  await widget.getByRole('spinbutton', { name: 'Database Availability, %' }).fill('');
  await expect(widget.locator('[data-overall]')).not.toContainText(/NaN|Infinity/);
});
