import { readFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import type { APIRoute } from 'astro';
import { careerDataDir, loadCareerData, portfolioProjects } from '../../../data/load.ts';

const mimeTypes: Record<string, string> = {
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
};

export function getStaticPaths() {
  return portfolioProjects(loadCareerData()).flatMap(project => project.screenshots.map(image => ({
    params: { project: project.id, file: image.file },
    props: { path: join(careerDataDir(), 'projects', project.id, 'assets', image.file) },
  })));
}

export const GET: APIRoute = ({ props }) => new Response(new Uint8Array(readFileSync(props.path)), {
  headers: { 'Content-Type': mimeTypes[extname(props.path)] },
});
