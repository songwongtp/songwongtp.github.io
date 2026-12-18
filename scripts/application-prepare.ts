import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { stringify } from 'yaml';
import { loadCareerData, root } from '../src/data/load.ts';
import { readResume, validateResume } from '../src/resume/config.ts';

const [output, variant = 'backend'] = process.argv.slice(2);
if (!output || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(variant)) throw new Error('Usage: application:prepare <version directory> [variant]');
const data = loadCareerData(join(root, 'content'), false);
const baseline = readResume(join(root, 'resumes', variant + '.yaml'));
validateResume(data, baseline);
const config = { ...baseline, review: 'needs-review', wording: {} };
writeFileSync(join(output, 'resume.yaml'), stringify(config), { flag: 'wx' });
