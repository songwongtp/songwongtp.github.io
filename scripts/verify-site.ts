import { readdir, readFile, stat } from 'node:fs/promises';
import { extname, join, resolve, relative, sep } from 'node:path';
import { root, loadCareerData, formatDate, portfolioProjects } from '../src/data/load.ts';
import { employerOrganizations, institutionOrganizations, type OrganizationPresentation } from '../src/site/organizations.ts';
import { existsSync } from 'node:fs';
import { chromium, type Locator } from 'playwright';

const directory = resolve(process.argv[2] || join(root, 'dist'));
const origin = 'https://portfolio-preview.invalid';
const data = loadCareerData();
const orderedEducation = [...data.education].sort((a,b)=>(b.date??'').localeCompare(a.date??''));
const institutions = [...new Set(orderedEducation.map(item => item.institution))];

async function verifyOrganizationHeading(heading: Locator, name: string, organization?: OrganizationPresentation) {
  if (await heading.count() !== 1 || (await heading.innerText()).replace(/\s+/g, ' ').trim() !== name) {
    throw new Error('Missing or duplicate organization heading: ' + name);
  }
  const links = heading.getByRole('link');
  if (await links.count() !== (organization?.url ? 1 : 0)) throw new Error('Incorrect organization link count: ' + name);
  if (organization?.url) {
    const link = heading.getByRole('link', { name, exact: true });
    if (await link.getAttribute('href') !== organization.url) throw new Error('Incorrect organization link: ' + name);
    await link.focus();
    await link.page().keyboard.press('Tab');
    await link.page().keyboard.press('Shift+Tab');
    if (!await link.evaluate(element => document.activeElement === element && element.matches(':focus-visible'))) {
      throw new Error('Organization link keyboard focus failed: ' + name);
    }
  }
  const marks = heading.locator('img');
  if (await marks.count() !== (organization?.mark ? 1 : 0)) throw new Error('Incorrect organization mark count: ' + name);
  if (organization?.mark) {
    if (await marks.getAttribute('src') !== organization.mark.src || await marks.getAttribute('alt') !== '') {
      throw new Error('Incorrect organization mark: ' + name);
    }
    await marks.evaluate(async element => {
      const mark = element as HTMLImageElement;
      await mark.decode();
      if (!mark.naturalWidth || !mark.naturalHeight) throw new Error('Missing organization image');
    });
  }
}

const types: Record<string, string> = { '.html':'text/html', '.css':'text/css', '.js':'text/javascript', '.svg':'image/svg+xml', '.png':'image/png', '.jpg':'image/jpeg', '.webp':'image/webp' };
async function localPath(url: URL) {
  const path = resolve(directory, '.' + decodeURIComponent(url.pathname));
  if (path !== directory && !path.startsWith(directory + sep)) throw new Error('Site path escapes output directory');
  return (await stat(path)).isDirectory() ? join(path, 'index.html') : path;
}
const files = (await readdir(directory, { recursive: true, withFileTypes: true })).filter(entry => entry.isFile() && entry.name.endsWith('.html'));
if (!files.some(file => file.name === 'index.html' && file.parentPath === directory)) throw new Error('Missing home page');
if (files.length !== portfolioProjects(data).length + 1) throw new Error('Unexpected project page count');
for (const project of data.projects.filter(project => project.portfolioVisible === false)) {
  if (existsSync(join(directory, 'projects', project.id))) throw new Error('Hidden project was built: ' + project.id);
}
if (!existsSync(join(directory, 'favicon.svg'))) throw new Error('Missing local favicon');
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
  for (const viewport of [{width:1440,height:1000},{width:390,height:844},{width:320,height:780}]) {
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
      const metadata = await page.evaluate(() => {
        const meta = Object.fromEntries([...document.querySelectorAll('meta[name],meta[property]')].map(element =>
          [element.getAttribute('name') ?? element.getAttribute('property'), element.getAttribute('content')]));
        return { title: document.title, description: meta.description, ogTitle: meta['og:title'],
          ogDescription: meta['og:description'], ogUrl: meta['og:url'], twitterTitle: meta['twitter:title'],
          twitterDescription: meta['twitter:description'], twitterCard: meta['twitter:card'],
          ogImage: meta['og:image'], ogImageWidth: meta['og:image:width'], ogImageHeight: meta['og:image:height'],
          ogImageAlt: meta['og:image:alt'], twitterImage: meta['twitter:image'], twitterImageAlt: meta['twitter:image:alt'],
          icon: document.querySelector('link[rel="icon"]')?.getAttribute('href') };
      });
      if (!metadata.description || metadata.description.length >= 160 || metadata.title !== metadata.ogTitle || metadata.title !== metadata.twitterTitle ||
          metadata.description !== metadata.ogDescription || metadata.description !== metadata.twitterDescription ||
          metadata.twitterCard !== 'summary_large_image' || metadata.icon !== '/favicon.svg' || !metadata.ogUrl || new URL(metadata.ogUrl).pathname !== new URL(url).pathname) {
        throw new Error('Invalid page metadata at ' + url);
      }
      if (!metadata.ogImage?.startsWith('https://') || metadata.ogImage !== new URL('/social-preview.png', metadata.ogUrl).href ||
          metadata.ogImageWidth !== '1200' || metadata.ogImageHeight !== '630' || metadata.ogImage !== metadata.twitterImage ||
          metadata.ogImageAlt !== 'Songwong Tasneeyapant, backend engineer and technical lead' || metadata.ogImageAlt !== metadata.twitterImageAlt) {
        throw new Error('Invalid social preview metadata at ' + url);
      }
      await page.evaluate(async path => {
        const image = new Image();
        image.src = path;
        await image.decode();
        if (image.naturalWidth !== 1200 || image.naturalHeight !== 630) throw new Error('Invalid social preview image dimensions');
      }, new URL(metadata.ogImage).pathname);
      const projectPage = data.projects.find(project => url === `${origin}/projects/${project.id}/`);
      for (const reference of projectPage?.references.filter(link => link.label === 'My pull requests') ?? []) {
        const link = page.locator('.project-external').getByRole('link', { name: reference.label, exact: true });
        if (!await link.isVisible() || (await link.innerText()).trim() !== reference.label || await link.getAttribute('href') !== reference.url) {
          throw new Error('My pull requests link must have a visible label and match the public reference: ' + projectPage?.id);
        }
      }
      if (url === origin + '/') {
        for (const project of portfolioProjects(data).filter(project => project.feature)) {
          const card = page.locator(`#projects-selected a[href*="/projects/${project.id}/"]`);
          if (await card.locator('h4').textContent() !== project.feature!.title ||
              await card.locator('.feature-copy p').textContent() !== project.feature!.summary) {
            throw new Error('Featured card differs from career data: ' + project.id);
          }
          const picture = card.locator('img.feature-picture');
          if (!project.feature!.picture || await picture.count() !== 1 || await picture.getAttribute('src') !== '/pixel/' + project.feature!.picture ||
              await picture.getAttribute('alt') !== '') throw new Error('Missing or incorrect featured picture: ' + project.id);
          await picture.evaluate(async element => {
            const image = element as HTMLImageElement;
            await image.decode();
            if (!image.naturalWidth || !image.naturalHeight || Number(image.getAttribute('width')) !== image.naturalWidth ||
                Number(image.getAttribute('height')) !== image.naturalHeight) throw new Error('Featured picture dimensions or loading failed');
          });
        }
        if (await page.locator('#projects-selected .feature-outcome').count()) throw new Error('Selected cards must omit outcomes');
        const highlightPictures = page.locator('.hero-aside img');
        if (await highlightPictures.count() !== 3) throw new Error('Missing highlight pictures');
        await highlightPictures.evaluateAll(async pictures => {
          for (const element of pictures) {
            const picture = element as HTMLImageElement;
            await picture.decode();
            if (picture.alt !== '' || picture.width !== 56 || picture.height !== 56 || !picture.naturalWidth) throw new Error('Invalid highlight picture');
          }
        });
        const expectedCompanyOrder = [...data.experience].sort((a, b) => b.period.start.localeCompare(a.period.start)).map(company => 'experience-' + company.id);
        const actualCompanyOrder = await page.locator('#experience > .company').evaluateAll(companies => companies.map(company => company.id));
        if (actualCompanyOrder.join(',') !== expectedCompanyOrder.join(',')) throw new Error('Experience entries are not in reverse chronological order');
        if (await page.locator('#experience-pagebites .role-details').count()) throw new Error('Unexpected PageBites project contributions');
        const pagebitesRadius = await page.locator('#experience-pagebites .organization-mark').evaluate(mark => getComputedStyle(mark).borderRadius);
        if (pagebitesRadius !== '6px') throw new Error('PageBites app icon should have rounded corners');
        for (const company of data.experience) {
          await verifyOrganizationHeading(page.locator('#experience-' + company.id + ' > div:first-child > h3'), company.name, employerOrganizations[company.id]);
        }
        const employerMarkLayouts = await page.locator('#experience .company > div:first-child > h3').evaluateAll(headings =>
          headings.flatMap(heading => {
            const mark = heading.querySelector('.organization-mark');
            const label = heading.querySelector('.organization-label');
            if (!mark || !label) return [];
            const icon = mark.getBoundingClientRect();
            const labelBox = label.getBoundingClientRect();
            const date = heading.nextElementSibling!.getBoundingClientRect();
            return [JSON.stringify([icon.width, icon.height, Math.round(labelBox.left - icon.right),
              Math.round(date.top - heading.getBoundingClientRect().bottom)])];
          }));
        if (new Set(employerMarkLayouts).size > 1) throw new Error('Inconsistent employer logo alignment or date spacing');
        const companyAlignment = await page.locator('#experience .company').evaluateAll(companies =>
          companies.flatMap(company => {
            const labelLeft = company.querySelector('.organization-label')!.getBoundingClientRect().left;
            const metadata = [...company.querySelectorAll(':scope > div:first-child > .date')];
            const roles = matchMedia('(max-width: 740px)').matches
              ? [...company.querySelectorAll('.role > h4, .role > p, .role > details')] : [];
            return [...metadata, ...roles].map(element =>
              Math.abs(element.getBoundingClientRect().left - labelLeft));
          }));
        if (companyAlignment.some(offset => offset > 1)) throw new Error('Company content should align with the organization name');
        const sectionInsets = await page.locator('main > .section:not(#projects)').evaluateAll(sections =>
          sections.flatMap(section => {
            const bounds = section.getBoundingClientRect();
            return [...section.children].filter(child => !child.classList.contains('section-head')).map(child => {
              const body = child.getBoundingClientRect();
              return [Math.round(body.left - bounds.left), Math.round(bounds.right - body.right)];
            });
          }));
        if (sectionInsets.some(([left, right]) => left < 1 || left !== right)) {
          throw new Error('Non-project sections need consistent horizontal content insets');
        }
        const heroInsets = await page.locator('.hero .hero-summary, .hero .actions, .hero-aside').evaluateAll(elements =>
          elements.map(element => {
            const style = getComputedStyle(element);
            return [parseFloat(style.marginInlineStart), parseFloat(style.marginInlineEnd)];
          }));
        const inset = sectionInsets[0]?.[0];
        if (heroInsets.some(([left, right]) => left !== inset || right !== inset)) {
          throw new Error('Hero content should use the same horizontal inset as other sections');
        }
        for (const { url, label } of data.profile.links.filter(link => ['github.com', 'linkedin.com', 'www.linkedin.com'].includes(new URL(link.url).hostname))) {
          const link = page.locator('.profile-links').getByRole('link', { name: label, exact: true });
          if (await link.count() !== 1 || await link.getAttribute('href') !== url ||
              (await link.innerText()).trim() || await link.getAttribute('title') !== label || await link.locator('svg[fill="currentColor"]').count() !== 1) {
            throw new Error(label + ' profile link should be an accessible icon-only link');
          }
          const size = await link.locator('svg').evaluate(icon => {
            const bounds = icon.getBoundingClientRect();
            return [bounds.width, bounds.height];
          });
          if (size.some(dimension => dimension !== 24)) throw new Error(label + ' profile icon has incorrect dimensions');
        }
        const institutionGroups = page.locator('#education > .education-institution');
        if (await institutionGroups.count() !== institutions.length) throw new Error('Incorrect education institution grouping');
        for (let i = 0; i < institutions.length; i++) {
          const institution = institutions[i];
          const group = institutionGroups.nth(i);
          await verifyOrganizationHeading(group.locator(':scope > h3'), institution, institutionOrganizations[institution]);
          const degrees = orderedEducation.filter(item => item.institution === institution);
          const entries = group.locator('.secondary-grid > .entry');
          if (await entries.count() !== degrees.length) throw new Error('Missing degree: ' + institution);
          for (let j = 0; j < degrees.length; j++) {
            const degree = degrees[j];
            const entry = entries.nth(j);
            const text = await entry.innerText();
            if (await entry.locator('h4').innerText() !== degree.credential ||
                (degree.date && !text.includes(formatDate(degree.date))) ||
                degree.details.some(detail => !text.includes(detail))) throw new Error('Degree details changed: ' + degree.id);
          }
        }
        for (const note of await page.locator('.role-period-note').all()) {
          const wrapsCleanly = await note.evaluate(element => {
            const container = element.parentElement!;
            const range = document.createRange();
            range.selectNodeContents(container.firstChild!);
            const period = range.getBoundingClientRect();
            const previous = element.getBoundingClientRect();
            return period.width + previous.width <= container.clientWidth || previous.top >= period.bottom;
          });
          if (!wrapsCleanly) throw new Error('Previous role note wrapped onto the date line');
        }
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
          if (panelIds[i] === 'projects-frontend') {
            const celatone = panel.locator('.project').filter({ has: page.locator('a[href*="/projects/celatone/"]') });
            const outcome = celatone.locator('.feature-outcome');
            if (!await outcome.isVisible()) throw new Error('Missing visible Celatone adoption scope in frontend tab');
            const adoption = await outcome.textContent();
            if (!adoption?.includes('73K combined monthly active users') || !adoption.includes('May 2024') || !adoption.includes('not deduplicated')) throw new Error('Missing Celatone adoption scope');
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
        const cacheLink = page.locator('.project-external').getByRole('link', { name: 'Cache pull request', exact: true });
        if (!await cacheLink.isVisible() || (await cacheLink.innerText()).trim() !== 'Cache pull request') {
          throw new Error('Cache pull request must have a visible, accessible label');
        }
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
        const acknowledgedIds = new Set(data.publications.filter(paper => paper.credit === 'acknowledged').map(paper => paper.id));
        for (const project of data.research.filter(item =>
          item.kind !== 'manuscript' && item.publications.length && item.publications.every(id => acknowledgedIds.has(id)))) {
          if (await page.locator('#research-projects .entry h4').filter({ hasText: project.title }).count() ||
              await page.locator('#research .credit-note').filter({ hasText: project.description }).count() !== 1) {
            throw new Error('Acknowledged project is missing or duplicated: ' + project.id);
          }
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
  console.log('Verified ' + files.length + ' pages on desktop and mobile (including 320px), and all local links.');
} finally { await browser.close(); }
