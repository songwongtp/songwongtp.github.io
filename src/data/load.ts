import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import { z } from 'zod';
import { markdownTargets, renderMarkdownSections } from './markdown.ts';
import {
  profileSchema, companySchema, projectSchema, educationSchema, courseworkSchema,
  achievementSchema, publicationSchema, researchSchema, teachingSchema, skillSchema, dateBounds,
  type CareerData, type Contribution, type Profile, type Project, type Role,
} from './schema.ts';

export const root = fileURLToPath(new URL('../../', import.meta.url));
export const preview = () => process.env.CAREER_PREVIEW === '1';
export const careerDataDir = () => resolve(process.env.CAREER_DATA_DIR || join(root, 'content'));

export function hasResumeDownload(profile: Profile) {
  return profile.resumeDownload === true && existsSync(preview() && process.env.CAREER_PREVIEW_PDF || join(root, 'public/resume.pdf'));
}

export function screenshotUrl(projectId: string, file: string) {
  return `/project-assets/${projectId}/${file}`;
}

export function readYaml(file: string): unknown {
  try { return parse(readFileSync(file, 'utf8')); }
  catch (error) { throw new Error(`Cannot read ${file}: ${error instanceof Error ? error.message : String(error)}`); }
}

function read<T>(schema: z.ZodType<T>, file: string): T {
  const result = schema.safeParse(readYaml(file));
  if (!result.success) throw new Error(`${file}: ${result.error.issues.map(i => `${i.path.join('.')}: ${i.message}`).join('; ')}`);
  return result.data;
}

function entries(dir: string, directory: boolean) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter(entry => directory ? entry.isDirectory() : entry.isFile() && entry.name.endsWith('.yaml'))
    .map(entry => join(dir, entry.name)).sort();
}

function unique<T extends { id: string }>(rows: T[], scope: string) {
  const ids = new Set<string>();
  for (const row of rows) {
    if (ids.has(row.id)) throw new Error(`Duplicate ID ${row.id} in ${scope}`);
    ids.add(row.id);
  }
  return ids;
}

export function contributions(data: CareerData): Map<string, { project: Project; contribution: Contribution }> {
  return new Map(data.projects.flatMap(project =>
    project.contributions.map(contribution => [`${project.id}.${contribution.id}`, { project, contribution }] as const)));
}

export function projectCompanies(data: CareerData, project: Project) {
  const companyIds = new Set(project.contributions.flatMap(contribution => contribution.roles.map(role => role.company)));
  return data.experience.filter(company => companyIds.has(company.id)).sort((a, b) => a.period.start.localeCompare(b.period.start));
}

export function portfolioProjects(data: CareerData) {
  return data.projects.filter(project => project.portfolioVisible !== false);
}

export function featuredProjects(data: CareerData) {
  return portfolioProjects(data).filter(project => project.feature)
    .sort((a, b) => a.feature!.order - b.feature!.order);
}

export function orderProjectsByCareer(data: CareerData): Project[] {
  const careers = new Map(data.projects.map(project => [project.id, projectCompanies(data, project)[0]?.period.start ?? '']));
  return [...data.projects].sort((a, b) =>
    careers.get(b.id)!.localeCompare(careers.get(a.id)!) ||
    (b.latestContribution ?? '').localeCompare(a.latestContribution ?? '') ||
    a.order - b.order || a.id.localeCompare(b.id));
}

export function loadCareerData(dir = careerDataDir(), allowUnreviewed = preview()): CareerData {
  dir = resolve(dir);
  const data: CareerData = {
    profile: read(profileSchema, join(dir, 'profile.yaml')),
    experience: entries(join(dir, 'experience'), false).map(file => {
      const company = read(companySchema, file);
      if (basename(file, '.yaml') !== company.id) throw new Error('Company filename must match its ID: ' + file);
      return company;
    }),
    projects: entries(join(dir, 'projects'), true).map(folder => {
      const project = read(projectSchema, join(folder, 'metadata.yaml'));
      if (basename(folder) !== project.id) throw new Error('Project directory must match its ID: ' + folder);
      for (const screenshot of project.screenshots) {
        const asset = join(folder, 'assets', screenshot.file);
        if (!existsSync(asset) || !statSync(asset).isFile()) throw new Error('Missing project screenshot: ' + asset);
      }
      const article = join(folder, 'case-study.md');
      return { ...project, caseStudy: existsSync(article) ? readFileSync(article, 'utf8') : undefined };
    }),
    education: read(z.array(educationSchema), join(dir, 'education.yaml')),
    coursework: existsSync(join(dir, 'coursework.yaml')) ? read(z.array(courseworkSchema), join(dir, 'coursework.yaml')) : [],
    achievements: read(z.array(achievementSchema), join(dir, 'achievements.yaml')),
    publications: read(z.array(publicationSchema), join(dir, 'publications.yaml')),
    research: existsSync(join(dir, 'research.yaml')) ? read(z.array(researchSchema), join(dir, 'research.yaml')) : [],
    teaching: existsSync(join(dir, 'teaching.yaml')) ? read(z.array(teachingSchema), join(dir, 'teaching.yaml')) : [],
    skills: read(z.array(skillSchema), join(dir, 'skills.yaml')),
  };
  validateCareerData(data, allowUnreviewed);
  data.projects = orderProjectsByCareer(data);
  return data;
}

export function validateCareerData(data: CareerData, allowUnreviewed = false) {
  const companies = unique(data.experience, 'companies');
  const skills = unique(data.skills, 'skills');
  unique(data.projects, 'projects');
  unique(data.education, 'education');
  unique(data.coursework, 'coursework');
  unique(data.achievements, 'achievements');
  const publications = unique(data.publications, 'publications');
  unique(data.research, 'research');
  unique(data.teaching, 'teaching');
  for (const publication of data.publications) {
    if (publication.credit === 'coauthor' && !publication.authors.includes(data.profile.name))
      throw new Error('Coauthored publication is missing the profile author: ' + publication.id);
  }
  for (const item of data.research) {
    for (const publication of item.publications) if (!publications.has(publication)) throw new Error('Unknown research publication: ' + publication);
  }
  const reviewable: { id: string; review: 'reviewed' | 'needs-review' }[] = [data.profile, ...data.experience, ...data.projects, ...data.education, ...data.coursework, ...data.achievements, ...data.publications, ...data.research, ...data.teaching, ...data.skills];
  const assertSkills = (ids: string[], scope: string) => {
    for (const value of ids) if (!skills.has(value)) throw new Error(`Unknown skill ${value} in ${scope}`);
  };
  for (const company of data.experience) {
    unique(company.roles, company.id + ' roles');
    for (const relationship of company.relationships) {
      if (!companies.has(relationship.company) || relationship.company === company.id) throw new Error('Invalid company relationship: ' + relationship.company);
    }
    for (const role of company.roles) {
      unique(role.responsibilities, company.id + '.' + role.id);
      reviewable.push(role, ...role.responsibilities);
      if (dateBounds(role.period.start)[1] < dateBounds(company.period.start)[0] ||
          (company.period.end && dateBounds(role.period.start)[0] > dateBounds(company.period.end)[1]) ||
          (company.period.end && role.period.end && dateBounds(role.period.end)[0] > dateBounds(company.period.end)[1])) {
        throw new Error('Role period outside company period: ' + company.id + '.' + role.id);
      }
    }
  }
  const visibleProjects = portfolioProjects(data);
  const features = data.projects.filter(project => project.feature);
  if (features.some(project => project.portfolioVisible === false)) throw new Error('Hidden project cannot be featured');
  if (new Set(features.map(project => project.feature!.order)).size !== features.length) throw new Error('Duplicate featured project order');
  const homeAnchors = new Set(['main', ...(data.experience.length ? ['experience'] : []), ...(visibleProjects.length ? ['projects'] : []),
    ...data.experience.map(company => 'experience-' + company.id), ...(features.length ? ['projects-selected'] : []),
    ...visibleProjects.map(project => 'projects-' + (project.portfolioArea ?? 'other')),
    ...(data.education.length + data.coursework.length + data.teaching.length ? ['education'] : []), ...(data.coursework.length ? ['coursework'] : []), ...(data.publications.length + data.research.length ? ['research'] : []),
    ...(data.research.some(item => item.kind !== 'manuscript') ? ['research-projects'] : []),
    ...(data.achievements.length ? ['achievements'] : []), ...(data.teaching.length ? ['teaching'] : []), ...(data.skills.length ? ['skills'] : [])]);
  const projectAnchors = new Map(visibleProjects.map(project => [project.id, new Set(['main', ...(project.caseStudy ? ['case-study', ...markdownTargets(project.caseStudy).anchors] : [])])]));
  for (const project of data.projects) {
    unique(project.contributions, project.id);
    const outcomeId = project.feature?.outcomeContribution;
    if (outcomeId && !project.contributions.some(contribution => contribution.id === outcomeId && contribution.outcome)) {
      throw new Error('Unknown featured outcome contribution: ' + project.id + '.' + outcomeId);
    }
    unique(project.screenshots.map(image => ({ id: image.file })), project.id + ' screenshots');
    const sections = new Set(project.caseStudy ? renderMarkdownSections(project.caseStudy).map(section => section.anchor) : []);
    for (const image of project.screenshots) {
      if (image.section && !sections.has(image.section)) throw new Error(`Unknown case study section ${image.section} for ${project.id}/${image.file}`);
    }
    reviewable.push(...project.screenshots.map(image => ({ id: project.id + '/' + image.file, review: image.review })));
    assertSkills(project.technologies, project.id);
    for (const contribution of project.contributions) {
      reviewable.push(contribution);
      assertSkills(contribution.technologies, project.id + '.' + contribution.id);
      for (const ref of contribution.roles) {
        if (!data.experience.find(company => company.id === ref.company)?.roles.some(role => role.id === ref.role)) {
          throw new Error('Unknown role reference: ' + ref.company + '.' + ref.role);
        }
      }
    }
    // Case studies link to static site routes, external URLs or same-page anchors.
    for (const target of project.portfolioVisible !== false && project.caseStudy ? markdownTargets(project.caseStudy).links : []) {
      if (/^https?:\/\//.test(target)) continue;
      const [rawPath, fragment] = target.split('#');
      const path = rawPath.replace(/\/$/, '');
      const linkedProject = path.startsWith('/projects/') && path.split('/').length === 3 ? path.split('/')[2] : undefined;
      if (target.startsWith('#') && (!fragment || projectAnchors.get(project.id)?.has(decodeURIComponent(fragment)))) continue;
      if (rawPath === '/' && (!fragment || homeAnchors.has(fragment))) continue;
      if (path === '/resume.pdf' && !fragment) continue;
      if (linkedProject && projectAnchors.has(linkedProject) && (!fragment || projectAnchors.get(linkedProject)?.has(decodeURIComponent(fragment)))) continue;
      if (path.startsWith('/assets/') && !path.includes('..') && existsSync(join(root, 'public', path))) continue;
      throw new Error('Invalid internal link in ' + project.id + ': ' + target);
    }
  }
  const pending = reviewable.filter(value => value.review !== 'reviewed');
  if (!allowUnreviewed && pending.length) throw new Error('Unreviewed career data: ' + pending.map(value => value.id).join(', '));
  return pending.map(value => value.id);
}

export function formatDate(value: string) {
  const [year, month, day] = value.split('-').map(Number);
  if (!month) return String(year);
  return new Intl.DateTimeFormat('en-GB', { month: 'short', year: 'numeric', ...(day ? { day: 'numeric' } : {}), timeZone: 'UTC' })
    .format(new Date(Date.UTC(year, month - 1, day ?? 1)));
}

export function formatPeriod(value: { start: string; end?: string }) {
  return formatDate(value.start) + ' – ' + (value.end ? formatDate(value.end) : 'Present');
}

export function groupRoles(roles: Role[]) {
  const groups = new Map<string, Role[]>();
  for (const role of roles) {
    const key = role.group ? 'group:' + role.group : 'role:' + role.id;
    const group = groups.get(key) ?? [];
    group.push(role);
    groups.set(key, group);
  }
  return [...groups.values()].map(group => {
    const chronological = [...group].sort((a, b) => a.period.start.localeCompare(b.period.start));
    const latest = chronological[chronological.length - 1];
    const previous = chronological.slice(0, -1).map(role => `${role.title} ${formatPeriod(role.period)}`);
    return {
      roles: group,
      title: latest.title,
      period: formatPeriod(latest.period),
      note: previous.length ? `(Previously ${previous.join(' · ')})` : '',
    };
  });
}
