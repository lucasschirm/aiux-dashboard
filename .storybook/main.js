import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {mergeConfig} from 'vite';
import {aiuxViteConfig, generateAppTailwind} from './aiux-vite.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(here, '..');
// Storybook validates static dirs before viteFinal runs, so create the generated dir now.
fs.mkdirSync(path.join(here, '.generated'), {recursive: true});

/** @type {import('@storybook/web-components-vite').StorybookConfig} */
const config = {
  framework: '@storybook/web-components-vite',
  stories: ['../src/lux/**/*.stories.js'],
  addons: ['@storybook/addon-a11y'],
  core: {disableTelemetry: true},
  staticDirs: [
    {
      from: '../node_modules/@servicenow/aiux/components/core/src/styles',
      to: '/__aiux/styles'
    },
    {
      from: '../node_modules/@servicenow/aiux/public/fonts',
      to: '/aiux/assets/core/fonts'
    },
    // The icon directive references /aiux/assets/core/icons/<name>.svg sprites.
    {
      from: '../node_modules/@servicenow/aiux/public/icons',
      to: '/aiux/assets/core/icons'
    },
    {from: './.generated', to: '/__aiux/app'},
    './static'
  ],
  async viteFinal(viteConfig) {
    await generateAppTailwind({
      projectRoot,
      outFile: path.join(here, '.generated', 'app-tailwind.css')
    });
    return mergeConfig(viteConfig, await aiuxViteConfig({projectRoot}));
  }
};

export default config;
