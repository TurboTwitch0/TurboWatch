import { expect, test } from '@playwright/test';
import { seedCreators, seedMessages } from '../lib/seed';

test.skip(Boolean(process.env.LIVE_TEST_BASE_URL), 'Uses the explicitly selected local sample inbox.');

for (const width of [320, 390]) {
  test(`phone inbox keeps keyboard focus and drafts through conversation navigation at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/?demo=1&view=messages');
    const recipient = page.locator('.conversation-item').first();
    const name = await recipient.locator('strong').evaluate(element => element.firstChild!.textContent!);
    await recipient.focus();
    await page.keyboard.press('Enter');
    const context = page.getByRole('group', { name: `Conversation with ${name}`, exact: true });
    await expect(context).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'Back to conversations', exact: true })).toBeFocused();
    const input = page.getByRole('textbox', { name: 'Your message', exact: true });
    await input.fill('Keep this unsent draft while returning to the inbox.');
    const back = page.getByRole('button', { name: 'Back to conversations', exact: true });
    await back.focus();
    await page.keyboard.press('Enter');
    await expect(recipient).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(context).toBeFocused();
    await expect(input).toHaveValue('Keep this unsent draft while returning to the inbox.');
    await input.focus();
    await expect(input).toBeFocused();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
}

test('returning from a new unsent phone conversation focuses people search', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const existing = new Set(seedMessages.flatMap(message => [message.senderId, message.recipientId]));
  const person = seedCreators.find(creator => !existing.has(creator.id))!;
  expect(person).toBeTruthy();
  await page.goto('/?demo=1&view=messages');
  const search = page.getByRole('textbox', { name: 'Find a person to message', exact: true });
  await search.fill(person.name);
  await page.locator('.conversation-item').filter({ hasText: person.name }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('group', { name: `Conversation with ${person.name}`, exact: true })).toBeFocused();
  await page.getByRole('textbox', { name: 'Your message', exact: true }).fill('A draft for someone new.');
  await page.getByRole('button', { name: 'Back to conversations', exact: true }).click();
  await expect(search).toBeFocused();
  await search.fill(person.name);
  await page.locator('.conversation-item').filter({ hasText: person.name }).click();
  await expect(page.getByRole('textbox', { name: 'Your message', exact: true })).toHaveValue('A draft for someone new.');
});

test('desktop conversation selection keeps list focus and composing does not move it', async ({ page }) => {
  await page.goto('/?demo=1&view=messages');
  const recipient = page.locator('.conversation-item').last();
  await recipient.focus();
  await page.keyboard.press('Enter');
  await expect(recipient).toBeFocused();
  const input = page.getByRole('textbox', { name: 'Your message', exact: true });
  await input.fill('An unsent desktop draft.');
  await expect(input).toBeFocused();
});
