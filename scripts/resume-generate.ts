import { join, resolve } from 'node:path';
import { copyFileSync } from 'node:fs';
import { loadCareerData, preview, root } from '../src/data/load.ts';
import { readResume } from '../src/resume/config.ts';
import { composeResume } from '../src/resume/compose.ts';
import { renderResumeHtml } from '../src/resume/html.ts';
import { renderPdf } from '../src/resume/pdf.ts';

const [variant = 'backend', outputArg] = process.argv.slice(2);
if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(variant)) throw new Error('Invalid variant ID');
const config = readResume(join(process.env.CAREER_RESUMES_DIR || join(root, 'resumes'), variant + '.yaml'));
if (config.id !== variant) throw new Error('Résumé variant file must match ID');
const data = loadCareerData();
const forSite = outputArg === '--site';
if (forSite && !data.profile.resumeDownload) {
  console.log('Public résumé download is disabled.');
  process.exit(0);
}
if (forSite && preview() && process.env.CAREER_PREVIEW_PDF && process.env.CAREER_PREVIEW_OUT_DIR) {
  copyFileSync(process.env.CAREER_PREVIEW_PDF, join(process.env.CAREER_PREVIEW_OUT_DIR, 'resume.pdf'));
  process.exit(0);
}
const output = outputArg && !forSite ? resolve(outputArg) : join(root, 'public', variant === 'backend' ? 'resume.pdf' : 'resumes/' + variant + '.pdf');
await renderPdf(renderResumeHtml(composeResume(data, config, undefined, preview()), preview()), output);
console.log('Generated ' + output);
