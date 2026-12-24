import { readdir, readFile, stat } from 'node:fs/promises';
import { extname, join, resolve, relative, sep } from 'node:path';
import { root } from '../src/data/load.ts';
import { existsSync } from 'node:fs';
import { chromium } from 'playwright';

const directory = resolve(process.argv[2] || join(root, 'dist'));
const origin = 'https://portfolio-preview.invalid';
const types: Record<string, string> = { '.html':'text/html', '.css':'text/css', '.js':'text/javascript', '.svg':'image/svg+xml', '.png':'image/png', '.jpg':'image/jpeg', '.webp':'image/webp' };
async function localPath(url: URL) {
  const path = resolve(directory, '.' + decodeURIComponent(url.pathname));
  if (path !== directory && !path.startsWith(directory + sep)) throw new Error('Site path escapes output directory');
  return (await stat(path)).isDirectory() ? join(path, 'index.html') : path;
}
const files = (await readdir(directory, { recursive: true, withFileTypes: true })).filter(entry => entry.isFile() && entry.name.endsWith('.html'));
if (!files.some(file => file.name === 'index.html' && file.parentPath === directory)) throw new Error('Missing home page');
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
const browser = await chromium.launch({
  headless: true,
  ...(executablePath ? { executablePath } : existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' }),
});
const links = new Set<string>();
const anchors = new Map<string, Set<string>>();
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const failed: string[] = [];
  page.on('pageerror', error => failed.push(error.message));
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    try {
      const path = await localPath(url);
      await route.fulfill({ body: await readFile(path), contentType: types[extname(path)] || 'application/octet-stream' });
    } catch {
      failed.push(url.pathname);
      await route.fulfill({ status: 404, body: 'Missing local asset' });
    }
  });
  for (const viewport of [{width:1440,height:1000},{width:390,height:844}]) {
    await page.setViewportSize(viewport);
    for (const file of files) {
      const path = '/' + relative(directory, join(file.parentPath, file.name)).split(sep).join('/');
      const url = origin + path.replace(/index\.html$/, '');
      await page.goto(url);
      const result = await page.evaluate(() => ({
        heading: document.querySelector('h1')?.textContent,
        overflow: document.documentElement.scrollWidth > window.innerWidth,
        links: [...document.querySelectorAll<HTMLAnchorElement>('a[href]')].map(link => link.href),
        anchors: [...document.querySelectorAll('[id]')].map(element => element.id),
      }));
      if (!result.heading || result.overflow) throw new Error('Invalid page layout at ' + url + ' (' + viewport.width + 'px)');
      if (url === origin + '/') {
        const tabs = page.getByRole('tab');
        const count = await tabs.count();
        const panelIds = await tabs.evaluateAll(items => items.map(tab => tab.getAttribute('aria-controls')!));
        for (let i = 0; i < count; i++) {
          const tab = tabs.nth(i);
          const panel = page.locator('#' + await tab.getAttribute('aria-controls'));
          if (await tab.getAttribute('aria-selected') !== 'true' || !await panel.isVisible()) {
            throw new Error('Project tab did not activate at ' + viewport.width + 'px');
          }
          if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)) {
            throw new Error('Project panel overflows at ' + viewport.width + 'px');
          }
          await tab.press('ArrowRight');
        }
        if (count && await tabs.first().getAttribute('aria-selected') !== 'true') {
          throw new Error('Project tab keyboard navigation did not wrap');
        }
        if (count > 1) {
          // Navigate by hash, switch tabs, then restore the prior selection with Back.
          await page.goto(origin + '/#' + panelIds[0]);
          await tabs.nth(1).click();
          await page.goBack();
          await tabs.first().and(page.locator('[aria-selected="true"]')).waitFor();
          for (let i = 0; i < count; i++) {
            await page.goto(origin + '/#' + panelIds[i]);
            await tabs.nth(i).and(page.locator('[aria-selected="true"]')).waitFor();
            if (!await page.locator('#' + panelIds[i]).isVisible()) throw new Error('Direct project tab link is hidden');
            const area = panelIds[i].replace('projects-', '');
            const link = page.locator('#' + panelIds[i]).getByRole('link').first();
            await link.click();
            const projectUrl = page.url();
            if (new URL(projectUrl).searchParams.get('from') !== area) throw new Error('Project link lost collection');
            await page.locator(`[data-project-back][href="/?tab=${area}#projects"]`).waitFor();
            const neighbors = await page.locator('.project-neighbors:visible a').evaluateAll(items => items.map(item => (item as HTMLAnchorElement).href));
            if (neighbors.some(href => new URL(href).searchParams.get('from') !== area)) throw new Error('Neighbor link lost collection');
            await page.goBack();
            await tabs.nth(i).and(page.locator('[aria-selected="true"]')).waitFor();
            await page.goForward();
            await page.waitForURL(projectUrl);
            await page.locator('[data-project-back]').click();
            await tabs.nth(i).and(page.locator('[aria-selected="true"]')).waitFor();
            await page.waitForFunction(() => {
              const heading = document.querySelector('#projects h2')!.getBoundingClientRect();
              const tabs = document.querySelector('[data-project-tabs]')!.getBoundingClientRect();
              return heading.top >= 0 && tabs.bottom <= innerHeight;
            });
            // A same-page shortcut can clear the return query without reloading.
            if (i > 0) {
              await page.locator('.nav-links a[href="/#projects"]').click();
              await tabs.first().and(page.locator('[aria-selected="true"]')).waitFor();
              await page.goBack();
              await tabs.nth(i).and(page.locator('[aria-selected="true"]')).waitFor();
            }
          }
        }
        await page.goto(origin + '/?tab=selected#projects');
        await page.locator('#tab-selected[aria-selected="true"]').waitFor();
        const selected = page.locator('#projects-selected .project-grid a');
        const featured = await selected.evaluateAll(links => links.map(link => new URL((link as HTMLAnchorElement).href).pathname));
        const core = '/projects/core-indexer/';
        const anvil = '/projects/anvil/';
        if (featured[featured.indexOf(core) + 1] !== anvil) throw new Error('Featured Core Indexer should be followed by Anvil');
        await selected.nth(featured.indexOf(core)).click();
        await page.locator('.next-project:visible[href="' + anvil + '?from=selected"]').click();
        await page.locator('[data-project-back][href="/?tab=selected#projects"]').click();
        await page.locator('#tab-selected[aria-selected="true"]').waitFor();
        await page.goto(origin + core);
        await page.locator('[data-project-back][href="/?tab=backend#projects"]').waitFor();
        const directNext = await page.locator('.next-project:visible').getAttribute('href');
        if (!directNext?.endsWith('?from=backend')) throw new Error('Direct entry lost its default collection');
        await page.locator('[data-project-back]').click();
        await page.locator('#tab-backend[aria-selected="true"]').waitFor();
        for (const id of ['coursework', 'teaching', 'research-projects']) {
          const details = page.locator('details#' + id);
          if (await details.count()) {
            await page.goto(origin + '/#' + id);
            await page.locator('details#' + id + '[open]').waitFor();
          }
        }
        await page.goto(origin + '/');
        for (const details of await page.locator('main details').all()) {
          if (await details.getAttribute('open') === null) await details.locator('summary').click();
          if (await details.getAttribute('open') === null) throw new Error('Career details did not open');
        }
        if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)) {
          throw new Error('Expanded career details overflow at ' + viewport.width + 'px');
        }
      }
      for (const link of result.links) links.add(link);
      anchors.set(await localPath(new URL(url)), new Set(result.anchors));
    }
  }
  for (const link of links) {
    const url = new URL(link);
    if (url.origin !== origin) continue;
    const path = await localPath(url);
    if (url.hash && anchors.has(path) && !anchors.get(path)!.has(decodeURIComponent(url.hash.slice(1)))) throw new Error('Broken page anchor: ' + url.href);
  }
  if (failed.length) throw new Error('Site resource errors: ' + failed.join(', '));
  console.log('Verified ' + files.length + ' pages on desktop and mobile, and all local links.');
} finally { await browser.close(); }
