// Logs in once through the instance login form (proxied by the dev server) and
// saves the session for the smoke tests. Credentials come only from the
// environment; nothing is written to the repo except the git-ignored
// test-results/app-auth.json.
import {mkdirSync, writeFileSync} from 'node:fs';
import {chromium} from '@playwright/test';

export default async function login(config) {
  const {baseURL, storageState} = config.projects[0].use;
  mkdirSync('test-results', {recursive: true});
  const user = process.env.APP_USER;
  const password = process.env.APP_PASSWORD;
  if (!user || !password) {
    // An empty session lets the suite load; the tests skip themselves.
    writeFileSync(storageState, JSON.stringify({cookies: [], origins: []}));
    return;
  }
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto(`${baseURL}/login.do`, {waitUntil: 'domcontentloaded'});
  await page.fill('#user_name', user);
  await page.fill('#user_password', password);
  await Promise.all([page.waitForLoadState('domcontentloaded'), page.click('#sysverb_login')]);
  await page.waitForURL((url) => !url.pathname.endsWith('/login.do'), {timeout: 30_000});
  await page.context().storageState({path: storageState});
  await browser.close();
}
