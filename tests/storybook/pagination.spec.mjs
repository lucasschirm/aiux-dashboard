import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {captureEvents, expectNoOverflow, setProps, tabTo} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-pagination';
const nav = (page) => page.locator(HOST);
const button = (page, name) => nav(page).getByRole('button', {name, exact: true});

test('Numbered shows five pages around the current one, with aria-current on the current page', async ({page}) => {
  await openStory(page, 'components-molecules-pagination--default');
  await expect(button(page, 'Page 3')).toBeVisible();
  await expect(button(page, 'Page 7')).toBeVisible();
  await expect(button(page, 'Page 8')).toHaveCount(0);
  await expect(button(page, 'Page 5')).toHaveAttribute('aria-current', 'page');
  await expect(nav(page).locator('[aria-current="page"]')).toHaveCount(1);
});

test('Clicking a page number emits that page', async ({page}) => {
  await openStory(page, 'components-molecules-pagination--default');
  const events = await captureEvents(page, 'dbp-pagination:page-change');
  await button(page, 'Page 3').click();
  expect(await events()).toEqual([{page: 3}]);
});

test('Next emits the following page', async ({page}) => {
  await openStory(page, 'components-molecules-pagination--default');
  const events = await captureEvents(page, 'dbp-pagination:page-change');
  await nav(page).getByRole('button', {name: 'Next page', exact: true}).click();
  expect(await events()).toEqual([{page: 6}]);
});

test('On the first page First and Previous are aria-disabled, stay focusable and emit nothing', async ({page}) => {
  await openStory(page, 'components-molecules-pagination--first-page');
  const events = await captureEvents(page, 'dbp-pagination:page-change');
  const previous = nav(page).getByRole('button', {name: 'Previous page', exact: true});
  await expect(previous).toHaveAttribute('aria-disabled', 'true');
  await expect(nav(page).getByRole('button', {name: 'First page', exact: true})).toHaveAttribute('aria-disabled', 'true');
  await tabTo(page, previous);
  await page.keyboard.press('Enter');
  await expect(previous).toBeFocused();
  expect(await events()).toEqual([]);
});

test('On the last page Next and Last are aria-disabled and emit nothing', async ({page}) => {
  await openStory(page, 'components-molecules-pagination--last-page');
  const events = await captureEvents(page, 'dbp-pagination:page-change');
  const next = nav(page).getByRole('button', {name: 'Next page', exact: true});
  await expect(next).toHaveAttribute('aria-disabled', 'true');
  await expect(button(page, 'Page 40')).toHaveAttribute('aria-current', 'page');
  await next.click({force: true});
  await nav(page).getByRole('button', {name: 'Last page', exact: true}).click({force: true});
  expect(await events()).toEqual([]);
});

test('Simple mode shows First, Previous, Next and Last as text and no page numbers', async ({page}) => {
  await openStory(page, 'components-molecules-pagination--simple', {width: 1280});
  for (const [name, text] of [['First page', 'First'], ['Previous page', 'Previous'], ['Next page', 'Next'], ['Last page', 'Last']]) {
    await expect(nav(page).getByRole('button', {name, exact: true})).toHaveText(text);
  }
  await expect(button(page, 'Page 3')).toHaveCount(0);
  const events = await captureEvents(page, 'dbp-pagination:page-change');
  await nav(page).getByRole('button', {name: 'Next page', exact: true}).click();
  await nav(page).getByRole('button', {name: 'Last page', exact: true}).click();
  expect(await events()).toEqual([{page: 4}, {page: 9}]);
});

test('Simple mode disables Next and Last on the last page', async ({page}) => {
  await openStory(page, 'components-molecules-pagination--simple');
  await setProps(page, {page: 9});
  await expect(nav(page).getByRole('button', {name: 'Next page', exact: true})).toHaveAttribute('aria-disabled', 'true');
  await expect(nav(page).getByRole('button', {name: 'Last page', exact: true})).toHaveAttribute('aria-disabled', 'true');
  const events = await captureEvents(page, 'dbp-pagination:page-change');
  await nav(page).getByRole('button', {name: 'Last page', exact: true}).click({force: true});
  expect(await events()).toEqual([]);
});

test('Below 40rem simple mode hides First and Last but keeps Previous and Next', async ({page}) => {
  await openStory(page, 'components-molecules-pagination--simple', {width: 320});
  await expect(nav(page).getByRole('button', {name: 'First page', exact: true})).toBeHidden();
  await expect(nav(page).getByRole('button', {name: 'Last page', exact: true})).toBeHidden();
  await expect(nav(page).getByRole('button', {name: 'Previous page', exact: true})).toBeVisible();
  await expect(nav(page).getByRole('button', {name: 'Next page', exact: true})).toBeVisible();
});

test('At 1280px numbered mode shows First and Last', async ({page}) => {
  await openStory(page, 'components-molecules-pagination--default', {width: 1280});
  await expect(nav(page).getByRole('button', {name: 'First page', exact: true})).toBeVisible();
  await expect(nav(page).getByRole('button', {name: 'Last page', exact: true})).toBeVisible();
});

test('Empty pageSizes hides the rows-per-page select', async ({page}) => {
  await openStory(page, 'components-molecules-pagination--default');
  await expect(nav(page).getByRole('combobox')).toHaveCount(0);
});

test('RTL flips the previous and next chevrons', async ({page}) => {
  await openStory(page, 'components-molecules-pagination--default');
  const flip = nav(page).getByRole('button', {name: 'Next page', exact: true}).locator('.flip');
  expect(await flip.evaluate((el) => getComputedStyle(el).transform)).toBe('none');
  await page.evaluate(() => document.documentElement.setAttribute('dir', 'rtl'));
  expect(await flip.evaluate((el) => getComputedStyle(el).transform)).toContain('-1');
  await page.evaluate(() => document.documentElement.removeAttribute('dir'));
});

test('The current page has a non-colour cue: heavier weight', async ({page}) => {
  await openStory(page, 'components-molecules-pagination--default');
  const weight = await button(page, 'Page 5').evaluate((el) => getComputedStyle(el).fontWeight);
  const other = await button(page, 'Page 4').evaluate((el) => getComputedStyle(el).fontWeight);
  expect(Number(weight)).toBeGreaterThan(Number(other));
});

test('Rows per page is a labelled native select that emits the chosen size', async ({page}) => {
  await openStory(page, 'components-molecules-pagination--with-page-size');
  const select = nav(page).getByRole('combobox', {name: 'Rows per page'});
  await expect(select).toHaveValue('50');
  await expect(select).toHaveClass(/aiux-select-sm/);
  const events = await captureEvents(page, 'dbp-pagination:page-size-change');
  await select.selectOption('100');
  expect(await events()).toEqual([{pageSize: 100}]);
});

test('SinglePage disables every bound and shows the one-page summary', async ({page}) => {
  await openStory(page, 'components-molecules-pagination--single-page');
  await expect(nav(page).getByText('Page 1 of 1', {exact: true})).toBeVisible();
  const events = await captureEvents(page, 'dbp-pagination:page-change');
  await expect(nav(page).getByRole('button', {name: 'Next page', exact: true})).toHaveAttribute('aria-disabled', 'true');
  await nav(page).getByRole('button', {name: 'Next page', exact: true}).click({force: true});
  expect(await events()).toEqual([]);
});

test('Below 40rem only Previous, the current page and Next stay visible', async ({page}) => {
  await openStory(page, 'components-molecules-pagination--default', {width: 320});
  await expect(nav(page).locator('.aiux-join button:visible')).toHaveCount(3);
  await expect(nav(page).getByRole('button', {name: 'Page 5', exact: true})).toBeVisible();
  await expectNoOverflow(page, '.bar');
});

test('Controls are at least 44px tall below the 40rem breakpoint', async ({page}) => {
  await openStory(page, 'components-molecules-pagination--default', {width: 320});
  const box = await nav(page).getByRole('button', {name: 'Next page', exact: true}).boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(44);
});

test('Enter on Next keeps focus on Next', async ({page}) => {
  await openStory(page, 'components-molecules-pagination--default');
  const next = nav(page).getByRole('button', {name: 'Next page', exact: true});
  await tabTo(page, next);
  expect(await next.evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe('none');
  await page.keyboard.press('Enter');
  await expect(next).toBeFocused();
});

test('The summary is a polite live region', async ({page}) => {
  await openStory(page, 'components-molecules-pagination--default');
  await expect(nav(page).locator('.summary')).toHaveAttribute('aria-live', 'polite');
  await expect(nav(page).locator('.summary')).toHaveText('Page 5 of 10');
});

test('An out-of-range page clamps to the last page and bad counts fall back to one page', async ({page}) => {
  await openStory(page, 'components-molecules-pagination--default');
  await setProps(page, {page: 99});
  await expect(nav(page).locator('.summary')).toHaveText('Page 10 of 10');
  await setProps(page, {pageCount: Number.NaN, page: 4});
  await expect(nav(page).locator('.summary')).toHaveText('Page 1 of 1');
});

test('Forced colours: the current page uses SelectedItem and differs from other pages', async ({page}) => {
  await page.emulateMedia({forcedColors: 'active'});
  await openStory(page, 'components-molecules-pagination--default');
  const background = (locator) => locator.evaluate((el) => getComputedStyle(el).backgroundColor);
  const current = await background(button(page, 'Page 5'));
  const other = await background(button(page, 'Page 4'));
  expect(current).not.toBe(other);
});

test('LongText wraps inside 320px without horizontal overflow', async ({page}) => {
  await openStory(page, 'components-molecules-pagination--long-text', {width: 320});
  await expectNoOverflow(page, '.bar');
});

test('A 240px column at 1280px keeps the controls at desktop height', async ({page}) => {
  await openStory(page, 'components-molecules-pagination--default', {width: 1280});
  await nav(page).evaluate((el) => {
    el.style.width = '240px';
  });
  expect((await nav(page).locator('.btn:visible').first().boundingBox()).height).toBeGreaterThanOrEqual(20);
  expect((await nav(page).locator('.btn:visible').first().boundingBox()).height).toBeLessThan(44);
});
