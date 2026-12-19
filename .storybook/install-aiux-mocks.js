const jsonResponse = ({status, body}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {'content-type': 'application/json'}
  });

const urlOf = (input) => (input instanceof Request ? input.url : String(input));

/**
 * Routes platform calls through `router`. Direct `window.fetch` calls (for
 * example theme-service preferences) go through a wrapper; AIUX's own requests
 * go through the public `registerFetchInterceptor`. Non-platform URLs pass
 * through unchanged.
 *
 * The wrapper is installed before the AIUX runtime is imported: the runtime
 * fetches user preferences while it loads, so a static import would race it.
 */
export async function installAiuxMocks(router) {
  const originalFetch = window.fetch.bind(window);
  window.fetch = async (input, init = {}) => {
    const handled = await router.handle({
      method: init.method ?? (input instanceof Request ? input.method : 'GET'),
      url: urlOf(input),
      body: init.body
    });
    return handled ? jsonResponse(handled) : originalFetch(input, init);
  };

  const {registerFetchInterceptor} = await import(
    '@servicenow/aiux/aiux-components-core'
  );
  registerFetchInterceptor(async (config, requestFn) => {
    // Client requests carry the parsed JSON as `data`; `body` is only set on
    // some transports.
    const handled = await router.handle({
      method: config.method,
      url: config.url,
      body: config.body ?? config.data
    });
    return handled ? jsonResponse(handled) : requestFn(config);
  });
}
