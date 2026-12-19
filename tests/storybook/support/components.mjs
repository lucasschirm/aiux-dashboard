// Assertions shared by the component specs (src/lux/components).
import {expect} from '@playwright/test';

/** Sets properties on the story's root component and waits for the render. */
export async function setProps(page, props) {
  await page.evaluate(async (values) => {
    const element = document.querySelector('#storybook-root').firstElementChild;
    Object.assign(element, values);
    await element.updateComplete;
  }, props);
}

/** The page does not scroll horizontally and the component root fits its box. */
export async function expectNoOverflow(page, selector = ':host > *') {
  const result = await page.evaluate((sel) => {
    const host = document.querySelector('#storybook-root').firstElementChild;
    const root = sel === ':host > *' ? host.shadowRoot.firstElementChild : host.shadowRoot.querySelector(sel);
    return {
      page: document.documentElement.scrollWidth - window.innerWidth,
      root: root ? root.scrollWidth - root.clientWidth : 0
    };
  }, selector);
  expect(result.page, 'page scrolls horizontally').toBeLessThanOrEqual(0);
  expect(result.root, 'component root overflows').toBeLessThanOrEqual(1);
}

/** No SVG geometry attribute in the component contains NaN or Infinity. */
export async function expectFiniteSvg(page) {
  const bad = await page.evaluate(() => {
    const found = [];
    const visit = (root) => {
      for (const el of root.querySelectorAll('*')) {
        for (const name of ['d', 'x', 'y', 'width', 'height', 'cx', 'cy', 'r', 'x1', 'x2', 'y1', 'y2', 'points', 'stroke-dasharray', 'transform', 'style']) {
          const value = el.getAttribute(name);
          if (value && /NaN|Infinity/.test(value)) found.push(`${el.tagName}[${name}]=${value}`);
        }
        if (el.shadowRoot) visit(el.shadowRoot);
      }
    };
    visit(document.querySelector('#storybook-root').firstElementChild.shadowRoot);
    return found;
  });
  expect(bad).toEqual([]);
}

/** Presses Tab until the locator has focus (max 30 presses), then asserts it. */
export async function tabTo(page, locator) {
  for (let i = 0; i < 30; i += 1) {
    if (await locator.evaluate((el) => el.matches(':focus'))) break;
    await page.keyboard.press('Tab');
  }
  await expect(locator).toBeFocused();
}

/** Collects the detail of every `name` event fired on the page. */
export async function captureEvents(page, name) {
  await page.evaluate((eventName) => {
    window.__events ??= {};
    window.__events[eventName] = [];
    document.addEventListener(eventName, (event) => window.__events[eventName].push(event.detail));
  }, name);
  return () => page.evaluate((eventName) => window.__events[eventName], name);
}
