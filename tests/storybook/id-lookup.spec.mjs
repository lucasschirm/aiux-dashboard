import {expect, test} from '@playwright/test';
import {openStory} from './support/story.mjs';
import {captureEvents, expectNoOverflow, tabTo} from './support/components.mjs';

const HOST = 'x-2350307-dashboar-dashboard-boilerplate-id-lookup';
const lookup = (page) => page.locator(HOST);
const input = (page) => lookup(page).getByRole('textbox');

test('The input is named by its label and shows the identifier in monospace', async ({page}) => {
  await openStory(page, 'components-molecules-id-lookup--default');
  await expect(input(page)).toHaveAccessibleName('Conversation sys_id');
  await expect(input(page)).toHaveValue('98354e68fbdd5750959ffda8beefdc1d');
  await expect(input(page)).toHaveClass(/font-mono/);
  await expect(lookup(page).getByText('ID', {exact: true})).toBeVisible();
});

test('Without a label the input still has an accessible name', async ({page}) => {
  await openStory(page, 'components-molecules-id-lookup--no-label');
  await expect(input(page)).toHaveAccessibleName('Identifier');
  await expect(input(page)).toHaveValue('98354e68fbdd5750959ffda8beefdc1d');
});

test('Enter submits the trimmed value', async ({page}) => {
  await openStory(page, 'components-molecules-id-lookup--default');
  const submits = await captureEvents(page, 'dbp-id-lookup:submit');
  await input(page).fill('  abc123  ');
  await input(page).press('Enter');
  expect(await submits()).toEqual([{value: 'abc123'}]);
});

test('The Trace button submits the value', async ({page}) => {
  await openStory(page, 'components-molecules-id-lookup--default');
  const submits = await captureEvents(page, 'dbp-id-lookup:submit');
  await lookup(page).getByRole('button', {name: 'Trace'}).click();
  expect(await submits()).toEqual([{value: '98354e68fbdd5750959ffda8beefdc1d'}]);
});

test('Enter on an empty or blank value submits nothing', async ({page}) => {
  await openStory(page, 'components-molecules-id-lookup--empty');
  const submits = await captureEvents(page, 'dbp-id-lookup:submit');
  await input(page).press('Enter');
  await input(page).fill('   ');
  await input(page).press('Enter');
  expect(await submits()).toHaveLength(0);
});

test('The submit label defaults to Trace', async ({page}) => {
  await openStory(page, 'components-molecules-id-lookup--default');
  await expect(lookup(page).getByRole('button', {name: 'Trace'})).toBeVisible();
});

test('The input and button take keyboard focus with a visible ring', async ({page}) => {
  await openStory(page, 'components-molecules-id-lookup--default');
  await tabTo(page, input(page));
  expect(await input(page).evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe('none');
  await page.keyboard.press('Tab');
  const button = lookup(page).getByRole('button', {name: 'Trace'});
  await expect(button).toBeFocused();
  expect(await button.evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe('none');
});

test('LongText stays inside a 320px viewport', async ({page}) => {
  await openStory(page, 'components-molecules-id-lookup--long-text', {width: 320});
  await expectNoOverflow(page, 'form');
});

test('The input and button are at least 44px tall at 320px', async ({page}) => {
  await openStory(page, 'components-molecules-id-lookup--default', {width: 320});
  expect((await input(page).boundingBox()).height).toBeGreaterThanOrEqual(44);
  expect((await lookup(page).getByRole('button', {name: 'Trace'}).boundingBox()).height).toBeGreaterThanOrEqual(44);
});

test('The frame has a visible solid border', async ({page}) => {
  await openStory(page, 'components-molecules-id-lookup--default');
  const frame = lookup(page).getByRole('form', {name: 'Trace a conversation'});
  const style = await frame.evaluate((el) => {
    const s = getComputedStyle(el);
    return {width: parseFloat(s.borderTopWidth), style: s.borderTopStyle};
  });
  expect(style.width).toBeGreaterThan(0);
  expect(style.style).toBe('solid');
});

test('The form landmark has its own name, distinct from the input label', async ({page}) => {
  await openStory(page, 'components-molecules-id-lookup--default');
  await expect(lookup(page).getByRole('form', {name: 'Trace a conversation'})).toBeVisible();
  await expect(input(page)).toHaveAccessibleName('Conversation sys_id');
});

test('A 240px column at 1280px keeps the input and button at desktop height', async ({page}) => {
  await openStory(page, 'components-molecules-id-lookup--default', {width: 1280});
  await lookup(page).evaluate((el) => {
    el.style.width = '240px';
  });
  for (const target of await lookup(page).locator('.target').all()) {
    expect((await target.boundingBox()).height).toBeGreaterThanOrEqual(20);
    expect((await target.boundingBox()).height).toBeLessThan(44);
  }
});

const ERROR = 'No conversation matches nope-123. Check the ID and try again.';

test('An error marks the input invalid and describes it with the message', async ({page}) => {
  await openStory(page, 'components-molecules-id-lookup--with-error');
  await expect(input(page)).toHaveAttribute('aria-invalid', 'true');
  await expect(input(page)).toHaveAccessibleDescription(ERROR);
  await expect(lookup(page).getByRole('alert').filter({hasText: ERROR})).toBeVisible();
});

test('Without an error the input is not invalid and has no description', async ({page}) => {
  await openStory(page, 'components-molecules-id-lookup--default');
  await expect(input(page)).not.toHaveAttribute('aria-invalid', /.*/);
  await expect(input(page)).toHaveAccessibleDescription('');
  await expect(lookup(page).getByRole('alert')).toHaveCount(0);
});

test('Setting the error from the host shows it, and clearing it removes the invalid state', async ({page}) => {
  await openStory(page, 'components-molecules-id-lookup--default');
  await page.evaluate(async (message) => {
    const element = document.querySelector('#storybook-root').firstElementChild;
    element.error = message;
    await element.updateComplete;
  }, ERROR);
  await expect(input(page)).toHaveAttribute('aria-invalid', 'true');
  await expect(input(page)).toHaveAccessibleDescription(ERROR);
  await page.evaluate(async () => {
    const element = document.querySelector('#storybook-root').firstElementChild;
    element.error = '';
    await element.updateComplete;
  });
  await expect(input(page)).not.toHaveAttribute('aria-invalid', /.*/);
  await expect(lookup(page).getByRole('alert')).toHaveCount(0);
});

test('The error stays readable at 320px without horizontal overflow', async ({page}) => {
  await openStory(page, 'components-molecules-id-lookup--with-error', {width: 320});
  await expectNoOverflow(page);
  await expect(lookup(page).getByRole('alert').filter({hasText: ERROR})).toBeVisible();
});

test('Clearing the error removes aria-describedby as well as aria-invalid', async ({page}) => {
  await openStory(page, 'components-molecules-id-lookup--with-error');
  await expect(input(page)).toHaveAttribute('aria-describedby', /.+/);
  await page.evaluate(async () => {
    const element = document.querySelector('#storybook-root').firstElementChild;
    element.error = '';
    await element.updateComplete;
  });
  await expect(input(page)).not.toHaveAttribute('aria-describedby', /.*/);
  await expect(input(page)).not.toHaveAttribute('aria-invalid', /.*/);
});

test('Two lookups on one page each describe their own error with a unique id', async ({page}) => {
  await openStory(page, 'components-molecules-id-lookup--with-error');
  await page.evaluate(async (message) => {
    const root = document.querySelector('#storybook-root');
    const second = document.createElement(root.firstElementChild.tagName.toLowerCase());
    second.value = 'other-id';
    second.error = message;
    root.append(second);
    await second.updateComplete;
  }, ERROR);
  const described = await page.evaluate(() =>
    [...document.querySelectorAll('#storybook-root > *')].map((el) => {
      const field = el.shadowRoot.querySelector('input');
      const id = field.getAttribute('aria-describedby');
      const message = el.shadowRoot.getElementById(id);
      return {id, text: message?.textContent ?? ''};
    })
  );
  expect(described).toHaveLength(2);
  expect(described[0].id).not.toBe(described[1].id);
  for (const item of described) {
    expect(item.text).toContain(ERROR);
  }
});
