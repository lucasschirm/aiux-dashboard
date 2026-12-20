import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {captureEvents, expectNoOverflow, setProps, tabTo} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-feed-card';
const card = (page) => page.locator(HOST);
const STORY = 'components-organisms-feed-card';
// Forces the host narrow at a desktop viewport: a container-keyed rule would
// make these controls 44px, the viewport-keyed rule must not.
const narrowHost = (page) =>
  page.evaluate(async () => {
    const el = document.querySelector('#storybook-root').firstElementChild;
    el.style.width = '300px';
    await el.updateComplete;
  });

const TITLE = 'Case CS9775757 is awaiting your information';

test('Default shows the badges, rank, score, reference and both actions', async ({page}) => {
  await openStory(page, `${STORY}--default`);
  await expect(card(page).getByRole('article', {name: TITLE})).toBeVisible();
  await expect(card(page).getByText('Action', {exact: true})).toBeVisible();
  await expect(card(page).getByText('P1', {exact: true})).toBeVisible();
  await expect(card(page).getByText('New', {exact: true})).toBeVisible();
  await expect(card(page).locator('.rank')).toHaveText('#1 · score 90');
  await expect(card(page).getByText('CS9775757', {exact: true})).toBeVisible();
  await expect(card(page).getByRole('button', {name: 'Why this card?'})).toHaveAttribute('aria-expanded', 'false');
});

test('Open task links to the item with its href', async ({page}) => {
  await openStory(page, `${STORY}--default`);
  await expect(card(page).getByRole('link', {name: 'Open task'})).toHaveAttribute('href', '#case-CS9775757');
});

test('An unsafe href renders no link', async ({page}) => {
  await openStory(page, `${STORY}--default`);
  await page.evaluate(async () => {
    const el = document.querySelector('#storybook-root').firstElementChild;
    el.item = {...el.item, href: 'javascript:alert(1)'};
    await el.updateComplete;
  });
  await expect(card(page).locator('a')).toHaveCount(0);
  await expect(card(page).getByRole('button', {name: 'Why this card?'})).toBeVisible();
});

test('Why this card? flips to the back, moves focus to Back and returns focus on Back', async ({page}) => {
  await openStory(page, `${STORY}--default`);
  const trigger = card(page).getByRole('button', {name: 'Why this card?'});
  await tabTo(page, trigger);
  await page.keyboard.press('Enter');

  const back = card(page).getByRole('button', {name: 'Back'});
  await expect(card(page).getByRole('heading', {name: 'Scoring detail'})).toBeVisible();
  await expect(back).toBeFocused();
  await expect(back).toHaveAttribute('aria-expanded', 'true');

  await page.keyboard.press('Enter');
  await expect(card(page).getByRole('heading', {name: 'Scoring detail'})).toHaveCount(0);
  await expect(card(page).getByRole('button', {name: 'Why this card?'})).toBeFocused();
  await expect(card(page).getByRole('button', {name: 'Why this card?'})).toHaveAttribute('aria-expanded', 'false');
});

test('Flipping reports the item id and the new state', async ({page}) => {
  await openStory(page, `${STORY}--default`);
  const events = await captureEvents(page, 'dbp-feed-card:flip');
  await card(page).getByRole('button', {name: 'Why this card?'}).click();
  await expect.poll(events).toHaveLength(1);
  expect((await events())[0]).toEqual({id: 'feed-1', flipped: true});
});

test('The back face lists the score breakdown in a named table', async ({page}) => {
  await openStory(page, `${STORY}--flipped`);
  const table = card(page).getByRole('table', {name: 'Score breakdown'});
  await expect(table).toBeVisible();
  await expect(table.getByRole('row')).toHaveCount(7);
  await expect(table.getByRole('row', {name: /Fatigue \(0 exposures\)/})).toContainText('0');
  await expect(card(page).getByRole('img', {name: /Score composition/})).toBeVisible();
});

test('One exposure reads in the singular in the score breakdown', async ({page}) => {
  await openStory(page, `${STORY}--flipped`);
  await setProps(page, {
    item: {
      id: 'one',
      title: 'Single exposure',
      type: 'Action',
      priority: 'P3',
      ref: 'S-1',
      isNew: false,
      description: 'One exposure',
      source: 'Marketing',
      due: '',
      rank: 1,
      intentNote: '',
      href: '',
      scores: {importance: 4, intent: 5, time: 2, exposures: 1, core: 36, fatigue: 0, boost: 0, final: 36}
    }
  });
  await expect(card(page).getByRole('row', {name: /^Fatigue \(1 exposure\)/})).toBeVisible();
});

test('A strategic boost is shown with a plus sign and a text label', async ({page}) => {
  await openStory(page, `${STORY}--flipped`);
  await setProps(page, {
    item: {
      id: 'boost',
      title: 'Boosted',
      type: 'Action',
      priority: 'P3',
      ref: 'B-1',
      isNew: false,
      description: 'Boosted item',
      source: 'Marketing',
      due: '',
      rank: 1,
      intentNote: '',
      href: '',
      scores: {importance: 4, intent: 5, time: 2, exposures: 8, core: 36, fatigue: 20, boost: 10, final: 26}
    }
  });
  await expect(card(page).getByRole('row', {name: /Strategic boost/})).toContainText('+10');
  await expect(card(page).getByRole('row', {name: /Final score/})).toContainText('26');
});

test('Awareness shows the awareness type badge', async ({page}) => {
  await openStory(page, `${STORY}--awareness`);
  await expect(card(page).getByText('Awareness', {exact: true})).toBeVisible();
});

test('NotNew hides the New badge', async ({page}) => {
  await openStory(page, `${STORY}--not-new`);
  await expect(card(page).getByText('New', {exact: true})).toHaveCount(0);
});

test('Empty shows dashes for missing fields', async ({page}) => {
  await openStory(page, `${STORY}--empty`);
  await expect(card(page).locator('.rank')).toHaveText('Score —');
  await expect(card(page).getByText('Source: —', {exact: true})).toBeVisible();
});

test('A missing item shows a message', async ({page}) => {
  await openStory(page, `${STORY}--default`);
  await setProps(page, {item: null});
  await expect(card(page).getByText('No task details to show.', {exact: true})).toBeVisible();
});

test('EdgeValues shows a zero score and never shows NaN', async ({page}) => {
  await openStory(page, `${STORY}--edge-values`);
  await expect(card(page).locator('.rank')).toHaveText('#12 · score 0');
  const text = await card(page).evaluate((el) => el.shadowRoot.textContent);
  expect(text).not.toMatch(/NaN|Infinity|undefined/);
});

test('The description clamps to two lines with the full text in title', async ({page}) => {
  await openStory(page, `${STORY}--long-text`);
  const description = card(page).locator('.desc');
  await expect(description).toHaveAttribute('title', /Attach the diagnostic bundle/);
  expect(await description.evaluate((el) => getComputedStyle(el).webkitLineClamp)).toBe('2');
});

test('The focus ring is visible on the toggle', async ({page}) => {
  await openStory(page, `${STORY}--default`);
  const trigger = card(page).getByRole('button', {name: 'Why this card?'});
  await tabTo(page, trigger);
  expect(await trigger.evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe('none');
});

test('LongText stays inside a 320px viewport', async ({page}) => {
  await openStory(page, `${STORY}--long-text`, {width: 320});
  await expectNoOverflow(page);
});

test('Default reflows at 320px without horizontal scroll', async ({page}) => {
  await openStory(page, `${STORY}--default`, {width: 320});
  await expectNoOverflow(page);
});

test('The back face keeps the task name as the article name', async ({page}) => {
  await openStory(page, `${STORY}--default`);
  await card(page).getByRole('button', {name: 'Why this card?'}).click();
  await expect(card(page).getByRole('article', {name: TITLE})).toBeVisible();
  await expect(card(page).getByRole('heading', {name: 'Scoring detail'})).toBeVisible();
});

test('The score table aligns its labels to the start and its values to the end', async ({page}) => {
  await openStory(page, `${STORY}--flipped`);
  const table = card(page).getByRole('table', {name: 'Score breakdown'});
  const finalLabel = table.getByRole('row', {name: /Final score/}).locator('th');
  const finalValue = table.getByRole('row', {name: /Final score/}).locator('td').last();
  expect(await finalLabel.evaluate((el) => getComputedStyle(el).textAlign)).toBe('start');
  expect(await finalValue.evaluate((el) => getComputedStyle(el).textAlign)).toBe('end');
});

test('Scores keep one decimal only when there is a fraction', async ({page}) => {
  await openStory(page, `${STORY}--flipped`);
  await setProps(page, {
    item: {
      id: 'frac',
      title: 'Fractions',
      type: 'Action',
      priority: 'P3',
      ref: 'F-1',
      isNew: false,
      description: '',
      source: '',
      due: '',
      rank: 2,
      intentNote: '',
      href: '',
      scores: {importance: 6, intent: 5, time: 4, exposures: 0, core: 60.4, fatigue: 0, boost: 0, final: 60}
    }
  });
  await expect(card(page).getByRole('row', {name: /Core score/})).toContainText('60.4');
  await expect(card(page).getByRole('row', {name: /Final score/})).toContainText(/\b60\b(?!\.)/);
});

test('The swatches use the series colours and are not transparent', async ({page}) => {
  await openStory(page, `${STORY}--flipped`);
  const swatches = card(page).locator('.swatch');
  await expect(swatches).toHaveCount(3);
  for (let i = 0; i < 3; i += 1) {
    const color = await swatches.nth(i).evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(color).not.toMatch(/^rgba\(0, 0, 0, 0\)$|^transparent$/);
  }
});

test('Reduced motion removes the face fade', async ({page}) => {
  await openStory(page, `${STORY}--default`);
  const face = card(page).locator('.face');
  expect(await face.evaluate((el) => getComputedStyle(el).animationName)).toBe('face-in');
  await page.emulateMedia({reducedMotion: 'reduce'});
  expect(await face.evaluate((el) => getComputedStyle(el).animationName)).toBe('none');
});

test('Forced colours keep the swatches and the focus ring visible', async ({page}) => {
  await openStory(page, `${STORY}--flipped`);
  await page.emulateMedia({forcedColors: 'active'});
  const swatch = card(page).locator('.swatch').first();
  expect(await swatch.evaluate((el) => getComputedStyle(el).forcedColorAdjust)).toBe('none');
  const back = card(page).getByRole('button', {name: 'Back'});
  await tabTo(page, back);
  expect(await back.evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe('none');
});

test('Touch targets are at least 44px tall at a 320px viewport', async ({page}) => {
  await openStory(page, `${STORY}--default`, {width: 320});
  const flip = await card(page).getByRole('button', {name: 'Why this card?'}).boundingBox();
  const link = await card(page).getByRole('link', {name: 'Open task'}).boundingBox();
  expect(flip.height).toBeGreaterThanOrEqual(44);
  expect(link.height).toBeGreaterThanOrEqual(44);
});

test('A narrow host at a 1280px viewport keeps the controls under 44px', async ({page}) => {
  await openStory(page, `${STORY}--default`, {width: 1280});
  await narrowHost(page);
  const flip = await card(page).getByRole('button', {name: 'Why this card?'}).boundingBox();
  const link = await card(page).getByRole('link', {name: 'Open task'}).boundingBox();
  expect(flip.height).toBeLessThan(44);
  expect(link.height).toBeLessThan(44);
});

test('An ISO due date is formatted as a calendar day and other due text is shown as given', async ({page}) => {
  await openStory(page, `${STORY}--iso-due`);
  await expect(card(page).getByText('Due: Dec 19', {exact: true})).toBeVisible();
  await expect(card(page).getByText('2026-12-19', {exact: true})).toHaveCount(0);

  const item = await page.evaluate(() => document.querySelector('#storybook-root').firstElementChild.item);
  await setProps(page, {item: {...item, due: 'Dec 19, 2026'}});
  await expect(card(page).getByText('Due: Dec 19, 2026', {exact: true})).toBeVisible();
});

test('A date-only value that is not a real date shows its raw text, not a dash', async ({page}) => {
  await openStory(page, `${STORY}--iso-due`);
  const item = await page.evaluate(() => document.querySelector('#storybook-root').firstElementChild.item);
  await setProps(page, {item: {...item, due: '2026-13-45'}});
  await expect(card(page).getByText('Due: 2026-13-45', {exact: true})).toBeVisible();
  await expect(card(page).getByText('Due: —', {exact: true})).toHaveCount(0);
});
