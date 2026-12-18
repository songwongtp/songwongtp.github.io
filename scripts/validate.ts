import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { loadCareerData, preview, root } from '../src/data/load.ts';
import { readResume, validateResume } from '../src/resume/config.ts';

const data = loadCareerData();
const resumeDir = process.env.CAREER_RESUMES_DIR || join(root, 'resumes');
for (const file of readdirSync(resumeDir).filter(name => name.endsWith('.yaml'))) {
  validateResume(data, readResume(join(resumeDir, file)), preview());
}
console.log(`Validated career data and résumé variants: ${data.experience.length} companies, ${data.projects.length} projects.`);
