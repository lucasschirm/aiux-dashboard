// Run as a child process by ssr.mjs, because the server DOM shim replaces globals. Server-renders one
// component per request with @lit-labs/ssr and serves the same sources to the browser, through Vite with
// Storybook's AIUX preset. Prints its URL once it listens.
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {createServer} from 'vite';
import {aiuxViteConfig} from '../../../.storybook/aiux-vite.mjs';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const load = (file) => import(pathToFileURL(file).href);

// The SSR packages are dependencies of @servicenow/aiux, not of the app.
const app = createRequire(path.join(projectRoot, 'package.json'));
const fromAiux = createRequire(fs.realpathSync(path.join(projectRoot, 'node_modules/@servicenow/aiux/package.json')));
const ssrDir = path.dirname(fromAiux.resolve('@lit-labs/ssr'));
// The development build, to match the development build of lit that Vite serves.
const hydrateSupport = path.join(fs.realpathSync(path.join(ssrDir, '../ssr-client')), 'development/lit-element-hydrate-support.js');

// The same DOM shim the production server installs, before anything defines an element.
const {installDomShim} = await load(app.resolve('@servicenow/aiux/aiux-ssr-shared/dom-shim'));
await installDomShim();
const {render} = await load(path.join(ssrDir, 'index.js'));
const {collectResult} = await load(path.join(ssrDir, 'lib/render-result.js'));
const {html, unsafeStatic} = await import('lit/static-html.js');

const config = await aiuxViteConfig({projectRoot});
let vite;
const page = {
  name: 'ssr-spec-page',
  configureServer(server) {
    server.middlewares.use('/__ssr', async (request, response) => {
      try {
        const {component, tag, props} = JSON.parse(new URL(request.url, 'http://x').searchParams.get('fixture'));
        await vite.ssrLoadModule(component);
        const name = unsafeStatic(tag);
        const markup = await collectResult(
          render(html`<${name} .data=${props.data} .label=${props.label} .options=${props.options} .value=${props.value}></${name}>`)
        );
        // No property is in the markup: the client script sets them, as a hydrating parent does.
        const script = `import ${JSON.stringify(`/@fs${hydrateSupport}`)};
          window.hydrate = async () => {
            Object.assign(document.querySelector(${JSON.stringify(tag)}), ${JSON.stringify(props)});
            await import(${JSON.stringify(component)});
          };`;
        response.setHeader('content-type', 'text/html');
        response.end(
          `<!doctype html><meta name="viewport" content="width=device-width"><body>${markup}<script type="module">${script}</script>`
        );
      } catch (error) {
        response.statusCode = 500;
        response.end(String(error.stack));
      }
    });
  }
};

vite = await createServer({
  ...config,
  plugins: [...config.plugins, page],
  configFile: false,
  root: projectRoot,
  appType: 'custom',
  logLevel: 'silent',
  cacheDir: path.join(projectRoot, 'node_modules/.cache/ssr-specs'),
  server: {port: 0, fs: {allow: [projectRoot, fs.realpathSync(ssrDir), path.dirname(hydrateSupport)]}},
  // lit is served unbundled, so the hydration support and the components share one copy of it.
  optimizeDeps: {
    ...config.optimizeDeps,
    exclude: [...config.optimizeDeps.exclude, 'lit', 'lit-html', 'lit-element', '@lit/reactive-element']
  }
});
await vite.listen();
console.log(`listening http://localhost:${vite.httpServer.address().port}`);
process.stdin.on('end', () => process.exit(0));
process.stdin.resume();
