import { mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname } from 'node:path';
import { chromium } from 'playwright';

export function launchBrowser() {
  const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
  return chromium.launch({
    headless: true,
    ...(executablePath ? { executablePath } : existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' }),
  });
}

export async function renderPdf(html: string, output: string) {
  await mkdir(dirname(output), { recursive: true });
  const browser = await launchBrowser();
  try {
    // Match the printable A4 area defined by the résumé's page margins.
    const printableWidth = Math.floor(180 * 96 / 25.4);
    const printableHeight = Math.floor(269 * 96 / 25.4);
    const page = await browser.newPage({ viewport: { width: printableWidth, height: printableHeight } });
    await page.emulateMedia({ media: 'print' });
    await page.setContent(html, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    // Prefer an explicitly selected company boundary when both pages fit.
    await page.evaluate(height => {
      const total = document.body.getBoundingClientRect().height;
      if (total <= height || total > height * 2) return;
      const candidates = [...document.querySelectorAll('article')].map(article => ({ article, top: article.getBoundingClientRect().top }))
        .filter(({ top }) => top > total - height + 12 && top < height - 12);
      const boundary = candidates.find(({ article }) => article.hasAttribute('data-preferred-page-break'))
        ?? candidates.sort((a, b) => Math.abs(a.top - total / 2) - Math.abs(b.top - total / 2))[0];
      if (boundary) boundary.article.style.breakBefore = 'page';
    }, printableHeight);
    await page.pdf({ path: output, format: 'A4', preferCSSPageSize: true, printBackground: true });
  } finally {
    await browser.close();
  }
}
