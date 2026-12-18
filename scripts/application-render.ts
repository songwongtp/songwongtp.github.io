import { writeFileSync } from 'node:fs';
import { loadCareerData, readYaml, root } from '../src/data/load.ts';
import { contactSchema, readResume } from '../src/resume/config.ts';
import { composeResume } from '../src/resume/compose.ts';
import { renderResumeHtml } from '../src/resume/html.ts';
import { renderPdf } from '../src/resume/pdf.ts';
import { join } from 'node:path';

const [configPath, contactPath, output, manifest] = process.argv.slice(2);
if (!configPath || !contactPath || !output || !manifest) throw new Error('Usage: application:render <config> <contact> <pdf> <manifest>');
const data = loadCareerData(join(root, 'content'), false);
const config = readResume(configPath);
const contact = contactSchema.parse(readYaml(contactPath));
const composed = composeResume(data, config, contact);
await renderPdf(renderResumeHtml(composed), output);
writeFileSync(manifest, JSON.stringify({ selectedContributionIds: composed.selectedContributionIds, wording: config.wording }, null, 2) + '\n');
