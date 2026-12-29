import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {captureEvents, expectNoOverflow, setProps, tabTo} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-combobox';
const host = (page) => page.locator(HOST);
const input = (page) => host(page).getByRole('combobox', {name: 'Preview as user'});
const listbox = (page) => host(page).getByRole('listbox');
const option = (page, index) => listbox(page).getByRole('option').nth(index);

test('The input is a combobox that starts collapsed with its label', async ({page}) => {
  await openStory(page, 'components-molecules-combobox--default');
  await expect(input(page)).toHaveAttribute('aria-expanded', 'false');
  await expect(input(page)).toHaveAttribute('aria-autocomplete', 'list');
  await expect(listbox(page)).toBeHidden();
});

test('The list opens at two characters and filters by label and description', async ({page}) => {
  await openStory(page, 'components-molecules-combobox--default');
  await input(page).fill('m');
  await expect(listbox(page)).toBeHidden();
  await input(page).fill('ma');
  await expect(listbox(page)).toBeVisible();
  await expect(input(page)).toHaveAttribute('aria-expanded', 'true');
  await expect(listbox(page).getByRole('option', {name: /Maya Chen/})).toBeVisible();
  await input(page).fill('ohaddad');
  await expect(listbox(page).getByRole('option')).toHaveCount(1);
  await expect(listbox(page).getByRole('option', {name: /Omar Haddad/})).toBeVisible();
});

test('ArrowDown and ArrowUp move aria-activedescendant and clamp at the ends', async ({page}) => {
  await openStory(page, 'components-molecules-combobox--default');
  await tabTo(page, input(page));
  // "ma" matches Maya Chen, Omar Haddad and Priya Raman.
  await input(page).fill('ma');
  await expect(listbox(page).getByRole('option')).toHaveCount(3);
  await expect(input(page)).toHaveAttribute('aria-activedescendant', /-opt-0$/);
  await page.keyboard.press('ArrowUp');
  await expect(input(page)).toHaveAttribute('aria-activedescendant', /-opt-0$/);
  for (let i = 0; i < 5; i += 1) await page.keyboard.press('ArrowDown');
  await expect(input(page)).toHaveAttribute('aria-activedescendant', /-opt-2$/);
  await expect(listbox(page).getByRole('option', {name: /Priya Raman/})).toHaveAttribute('aria-selected', 'true');
});

test('ArrowDown opens the list again after Escape closed it', async ({page}) => {
  await openStory(page, 'components-molecules-combobox--default');
  await tabTo(page, input(page));
  await input(page).fill('ma');
  await page.keyboard.press('Escape');
  await expect(listbox(page)).toBeHidden();
  await page.keyboard.press('ArrowDown');
  await expect(listbox(page)).toBeVisible();
  await expect(input(page)).toHaveAttribute('aria-activedescendant', /-opt-0$/);
});

test('Escape closes the list and clears aria-activedescendant', async ({page}) => {
  await openStory(page, 'components-molecules-combobox--default');
  await tabTo(page, input(page));
  await input(page).fill('ma');
  await expect(input(page)).toHaveAttribute('aria-activedescendant', /-opt-0$/);
  await page.keyboard.press('Escape');
  await expect(input(page)).not.toHaveAttribute('aria-activedescendant');
  await expect(input(page)).toHaveAttribute('aria-expanded', 'false');
  await expect(input(page)).toBeFocused();
});

test('Hovering an option makes it the active option', async ({page}) => {
  await openStory(page, 'components-molecules-combobox--default');
  await input(page).fill('ma');
  await option(page, 1).hover();
  await expect(option(page, 1)).toHaveAttribute('aria-selected', 'true');
  await expect(input(page)).toHaveAttribute('aria-activedescendant', /-opt-1$/);
});

test('Clicking an option picks it once', async ({page}) => {
  await openStory(page, 'components-molecules-combobox--default');
  const picks = await captureEvents(page, 'dbp-combobox:select');
  await input(page).fill('ma');
  await listbox(page).getByRole('option', {name: /Omar Haddad/}).click();
  expect(await picks()).toEqual([{value: 'u3'}]);
  await expect(input(page)).toHaveValue('Omar Haddad');
  await expect(listbox(page)).toBeHidden();
});

test('Enter picks the active option once, shows its label and closes the list', async ({page}) => {
  await openStory(page, 'components-molecules-combobox--default');
  const picks = await captureEvents(page, 'dbp-combobox:select');
  await tabTo(page, input(page));
  await input(page).fill('maya');
  await page.keyboard.press('Enter');
  expect(await picks()).toEqual([{value: 'u2'}]);
  await expect(input(page)).toHaveValue('Maya Chen');
  await expect(listbox(page)).toBeHidden();
  await expect(input(page)).toBeFocused();
});

test('A query with no match shows the no-match message and no options', async ({page}) => {
  await openStory(page, 'components-molecules-combobox--no-match');
  await expect(host(page).getByRole('status')).toHaveText('No matches for "zzz"');
  await expect(listbox(page).getByRole('option')).toHaveCount(0);
});

test('A custom noMatchText replaces the default message', async ({page}) => {
  await openStory(page, 'components-molecules-combobox--default');
  await setProps(page, {noMatchText: 'Nobody matches that search'});
  await input(page).fill('zzz');
  await expect(host(page).getByRole('status')).toHaveText('Nobody matches that search');
});

test('WithValue shows the selected label in the input', async ({page}) => {
  await openStory(page, 'components-molecules-combobox--with-value');
  await expect(input(page)).toHaveValue('Maya Chen');
});

test('The field shows a visible focus ring when the input has keyboard focus', async ({page}) => {
  await openStory(page, 'components-molecules-combobox--default');
  await tabTo(page, input(page));
  expect(await host(page).locator('.cb-field').evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe('none');
});

test('The active option uses the selected-item colours in forced colours', async ({page}) => {
  await page.emulateMedia({forcedColors: 'active'});
  await openStory(page, 'components-molecules-combobox--default');
  await tabTo(page, input(page));
  await input(page).fill('ma');
  await expect(listbox(page).getByRole('option')).toHaveCount(3);
  const activeBg = await option(page, 0).evaluate((el) => getComputedStyle(el).backgroundColor);
  const idleBg = await option(page, 1).evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(activeBg).not.toBe(idleBg);
});

test('The Open story shows the option list with avatars', async ({page}) => {
  await openStory(page, 'components-molecules-combobox--open');
  await expect(listbox(page)).toBeVisible();
  await expect(listbox(page).getByRole('option')).toHaveCount(3);
  await expect(host(page).locator('x-2350307-dashboar-dashboard-boilerplate-avatar')).toHaveCount(3);
});

test('Empty options render the label and an input with no list', async ({page}) => {
  await openStory(page, 'components-molecules-combobox--empty');
  await expect(host(page).getByText('Preview as user')).toBeVisible();
  await tabTo(page, input(page));
  await input(page).fill('zz');
  await expect(host(page).getByRole('status')).toHaveText('No matches for "zz"');
});

test('Long text stays inside a 320px viewport', async ({page}) => {
  await openStory(page, 'components-molecules-combobox--long-text', {width: 320});
  await expect(input(page)).toHaveValue('Alexandra Konstantinopoulou-Richardson from the regional operations team');
  await expectNoOverflow(page, '.cb-field');
});

test('A 240px column at 1280px keeps the field at desktop height', async ({page}) => {
  await openStory(page, 'components-molecules-combobox--default', {width: 1280});
  await host(page).evaluate((el) => {
    el.style.width = '240px';
  });
  expect((await host(page).locator('.cb-field').boundingBox()).height).toBeGreaterThanOrEqual(20);
  expect((await host(page).locator('.cb-field').boundingBox()).height).toBeLessThan(44);
});

test('The field is at least 44px tall at 320px', async ({page}) => {
  await openStory(page, 'components-molecules-combobox--default', {width: 320});
  expect((await host(page).locator('.cb-field').boundingBox()).height).toBeGreaterThanOrEqual(44);
});

const PICKED = 'components-molecules-combobox--with-value';
const names = (page) => listbox(page).getByRole('option').locator('.cb-name');
const EVERYONE = ['OneCX User018', 'Maya Chen', 'Omar Haddad', 'Priya Raman'];
const selection = (page) => input(page).evaluate((el) => el.value.slice(el.selectionStart, el.selectionEnd));
const closed = (page) => expect(input(page)).toHaveAttribute('aria-expanded', 'false');

// Maya Chen is the current option: checked for sight and for screen readers, and active.
async function expectFullList(page) {
  await expect(names(page)).toHaveText(EVERYONE);
  await expect(option(page, 1)).toHaveAccessibleName(/Maya Chen.*Current selection/);
  await expect(option(page, 1).locator('.cb-check svg')).toBeVisible();
  await expect(listbox(page).locator('.cb-check')).toHaveCount(1);
  await expect(input(page)).toHaveAttribute('aria-activedescendant', /-opt-1$/);
  await expect(option(page, 1)).toHaveAttribute('aria-selected', 'true');
}

test('With a value: click, type omar, press Enter picks Omar once', async ({page}) => {
  await openStory(page, PICKED);
  const picks = await captureEvents(page, 'dbp-combobox:select');
  await input(page).click();
  await expectFullList(page);
  expect(await selection(page)).toBe('Maya Chen');
  await page.keyboard.type('omar');
  await expect(names(page)).toHaveText(['Omar Haddad']);
  await page.keyboard.press('Enter');
  expect(await picks()).toEqual([{value: 'u3'}]);
  await closed(page);
  await expect(input(page)).toBeFocused();
  await expect.poll(() => selection(page)).toBe('Omar Haddad');
  // The new label is selected, so typing starts another search.
  await page.keyboard.type('pri');
  await expect(names(page)).toHaveText(['Priya Raman']);
});

test('With a value: Tab in opens the full list and Enter emits nothing', async ({page}) => {
  await openStory(page, PICKED);
  const picks = await captureEvents(page, 'dbp-combobox:select');
  await tabTo(page, input(page));
  await expectFullList(page);
  expect(await selection(page)).toBe('Maya Chen');
  await page.keyboard.press('Enter');
  await closed(page);
  expect(await picks()).toEqual([]);
  await expect(input(page)).toHaveValue('Maya Chen');
});

test('With a value: clicking the current option closes the list and emits nothing', async ({page}) => {
  await openStory(page, PICKED);
  const picks = await captureEvents(page, 'dbp-combobox:select');
  await input(page).click();
  await option(page, 1).click();
  await closed(page);
  expect(await picks()).toEqual([]);
  await expect(input(page)).toBeFocused();
  expect(await selection(page)).toBe('Maya Chen');
});

test('With a value: one typed character replaces the label and waits for min-chars', async ({page}) => {
  await openStory(page, PICKED);
  await tabTo(page, input(page));
  await page.keyboard.type('o');
  await expect(input(page)).toHaveValue('o');
  await closed(page);
});

test('With a value: Escape restores the label, keeps focus and lets typing search again', async ({page}) => {
  await openStory(page, PICKED);
  const picks = await captureEvents(page, 'dbp-combobox:select');
  await tabTo(page, input(page));
  await page.keyboard.type('pri');
  await page.keyboard.press('Escape');
  await closed(page);
  await expect(input(page)).toHaveValue('Maya Chen');
  await expect(input(page)).toBeFocused();
  await expect.poll(() => selection(page)).toBe('Maya Chen');
  await page.keyboard.type('omar');
  await expect(names(page)).toHaveText(['Omar Haddad']);
  expect(await picks()).toEqual([]);
});

test('With a value: after Escape a click opens the full list and keeps the text selected', async ({page}) => {
  await openStory(page, PICKED);
  await input(page).click();
  await page.keyboard.press('Escape');
  await closed(page);
  await input(page).click();
  await expectFullList(page);
  expect(await selection(page)).toBe('Maya Chen');
});

test('With a value: with the list open, a further click places the cursor', async ({page}) => {
  await openStory(page, PICKED);
  await input(page).click();
  await expect(listbox(page)).toBeVisible();
  const box = await input(page).boundingBox();
  await page.mouse.click(box.x + box.width - 10, box.y + box.height / 2);
  await expect(listbox(page)).toBeVisible();
  expect(await selection(page)).toBe('');
});

test('With a value: ArrowDown on a closed box opens the full list on the current option', async ({page}) => {
  await openStory(page, PICKED);
  await input(page).click();
  await page.keyboard.press('Escape');
  await page.keyboard.press('ArrowDown');
  await expectFullList(page);
});

test('With a value: typing then Tab away restores the label and emits nothing', async ({page}) => {
  await openStory(page, PICKED);
  const picks = await captureEvents(page, 'dbp-combobox:select');
  await tabTo(page, input(page));
  await page.keyboard.type('pri');
  await page.keyboard.press('Tab');
  await expect(input(page)).not.toBeFocused();
  await expect(input(page)).toHaveValue('Maya Chen');
  await closed(page);
  expect(await picks()).toEqual([]);
});

test('Focus moved from code selects the label and leaves the list closed, also for a later value', async ({page}) => {
  await openStory(page, 'components-molecules-combobox--default');
  await input(page).focus();
  await setProps(page, {value: 'u3'});
  await expect.poll(() => selection(page)).toBe('Omar Haddad');
  await closed(page);
  await setProps(page, {value: 'u2'});
  await expect.poll(() => selection(page)).toBe('Maya Chen');
  await closed(page);
});

test('The OpenOnSelection story lists everyone with the current user checked', async ({page}) => {
  await openStory(page, 'components-molecules-combobox--open-on-selection');
  await expectFullList(page);
});

test('Opening on a selection far down a long list scrolls it into view', async ({page}) => {
  await openStory(page, 'components-molecules-combobox--default');
  await setProps(page, {
    options: Array.from({length: 30}, (_, i) => ({value: `n${i}`, label: `User ${i}`})),
    value: 'n25'
  });
  await input(page).click();
  await expect(listbox(page).getByRole('option', {name: /User 25/})).toBeInViewport();
});

// A press that gives no click must leave the label selected, so typing still replaces it.
async function expectSearchReplaces(page) {
  await expect.poll(() => selection(page)).toBe('Maya Chen');
  await page.keyboard.type('omar');
  await expect(names(page)).toHaveText(['Omar Haddad']);
}

test('With a value: a right-click on the closed box keeps the label selected', async ({page}) => {
  await openStory(page, PICKED);
  await input(page).click();
  await page.keyboard.press('Escape');
  await input(page).click({button: 'right'});
  await closed(page);
  await expectSearchReplaces(page);
});

for (const [from, enter] of [
  ['a focused', async (page) => {
    await input(page).click();
    await page.keyboard.press('Escape');
  }],
  ['an unfocused', async () => {}]
]) {
  test(`With a value: a press on ${from} box released outside keeps the label selected`, async ({page}) => {
    await openStory(page, PICKED);
    await enter(page);
    const box = await input(page).boundingBox();
    await page.mouse.move(box.x + 30, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + 60, box.y + 200, {steps: 5});
    await page.mouse.up();
    await closed(page);
    await expectSearchReplaces(page);
  });
}

// Puts the pointer, while the list is closed, where the third option is about to appear.
async function restPointer(page) {
  const box = await input(page).boundingBox();
  await page.mouse.move(box.x + 60, box.y + box.height + 125);
}

for (const [how, open] of [
  ['Tab', async (page) => {
    await restPointer(page);
    await tabTo(page, input(page));
  }],
  ['Escape then ArrowDown', async (page) => {
    await tabTo(page, input(page));
    await page.keyboard.press('Escape');
    await restPointer(page);
    await page.keyboard.press('ArrowDown');
  }]
]) {
  test(`A pointer resting where the list appears does not change the active row (${how})`, async ({page}) => {
    await openStory(page, PICKED);
    const picks = await captureEvents(page, 'dbp-combobox:select');
    await open(page);
    await expect(listbox(page)).toBeVisible();
    await expect.poll(() => option(page, 2).evaluate((el) => el.matches(':hover'))).toBe(true);
    // Chrome reports a list that appeared under the pointer a few frames late; nothing marks that it has.
    await page.waitForTimeout(300);
    await expect(input(page)).toHaveAttribute('aria-activedescendant', /-opt-1$/);
    await page.keyboard.press('Enter');
    await closed(page);
    expect(await picks()).toEqual([]);
  });
}

test('Escape on a closed, unedited box selects the label again', async ({page}) => {
  await openStory(page, PICKED);
  await tabTo(page, input(page));
  await page.keyboard.press('Escape');
  await page.keyboard.press('ArrowLeft');
  await expect.poll(() => selection(page)).toBe('');
  await page.keyboard.press('Escape');
  await expectSearchReplaces(page);
});

test('Escape that cancels a composition leaves the list and the typed text alone', async ({page}) => {
  await openStory(page, PICKED);
  await tabTo(page, input(page));
  await page.keyboard.type('pri');
  await input(page).dispatchEvent('keydown', {key: 'Escape', isComposing: true, bubbles: true, composed: true});
  await expect(input(page)).toHaveValue('pri');
  await expect(listbox(page)).toBeVisible();
});
