import { readdir, readFile, stat } from 'node:fs/promises';
import { extname, join, resolve, relative, sep } from 'node:path';
import { root } from '../src/data/load.ts';
import { launchBrowser } from '../src/resume/pdf.ts';

const directory = resolve(process.argv[2] || join(root, 'dist'));
const origin = 'https://portfolio-preview.invalid';
const types: Record<string, string> = { '.html':'text/html', '.css':'text/css', '.js':'text/javascript', '.pdf':'application/pdf', '.svg':'image/svg+xml', '.png':'image/png', '.jpg':'image/jpeg', '.webp':'image/webp' };
async function localPath(url: URL) {
  const path = resolve(directory, '.' + decodeURIComponent(url.pathname));
  if (path !== directory && !path.startsWith(directory + sep)) throw new Error('Site path escapes output directory');
  return (await stat(path)).isDirectory() ? join(path, 'index.html') : path;
}
const files = (await readdir(directory, { recursive: true, withFileTypes: true })).filter(entry => entry.isFile() && entry.name.endsWith('.html'));
if (!files.some(file => file.name === 'index.html' && file.parentPath === directory)) throw new Error('Missing home page');
const browser = await launchBrowser();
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
      for (const link of result.links) links.add(link);
      anchors.set(await localPath(new URL(url)), new Set(result.anchors));
    }
  }
  for (const link of links) {
    const url = new URL(link);
    if (url.origin !== origin) continue;
    const path = await localPath(url);
    if (url.pathname === '/resume.pdf' && (await readFile(path)).subarray(0, 5).toString() !== '%PDF-') throw new Error('Invalid résumé PDF');
    if (url.hash && anchors.has(path) && !anchors.get(path)!.has(decodeURIComponent(url.hash.slice(1)))) throw new Error('Broken page anchor: ' + url.href);
  }
  if (failed.length) throw new Error('Site resource errors: ' + failed.join(', '));
  console.log('Verified ' + files.length + ' pages on desktop and mobile, and all local links.');
} finally { await browser.close(); }
