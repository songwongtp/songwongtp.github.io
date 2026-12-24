import { loadCareerData } from '../src/data/load.ts';

const data = loadCareerData();
console.log(`Validated career data: ${data.experience.length} companies, ${data.projects.length} projects.`);
