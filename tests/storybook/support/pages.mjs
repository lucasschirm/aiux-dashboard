// Playwright helpers for the route page stories (src/lux/pages).

/** Calls recorded by the stub router's navigate(), in order. */
export function navigations(page) {
  return page.evaluate(() => window.__aiuxMocks.navigations);
}

/** The `data` property of the first `tag` element inside the story's page shadow root. */
export function templateData(page, tag) {
  return page.evaluate(
    (name) =>
      document.querySelector('#storybook-root').firstElementChild.shadowRoot.querySelector(name).data,
    tag
  );
}
