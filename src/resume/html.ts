import type { ResumeView } from './compose.ts';
import { formatDate, formatPeriod } from '../data/load.ts';
import { citationAuthors, citationDetails } from '../data/citation.ts';

export function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]!));
}
const e = escapeHtml;
const row = (title: string, date = '') => `<div class="row"><span>${title}</span>${date ? `<time>${e(date)}</time>` : ''}</div>`;
const section = (title: string, body: string) => body ? `<section><h2>${e(title)}</h2>${body}</section>` : '';
const bulletList = (items: string[]) => items.length ? `<ul>${items.map(item => `<li>${e(item)}</li>`).join('')}</ul>` : '';
type ResumeRole = ResumeView['experience'][number]['roles'][number];
const roleList = (role: ResumeRole, projectsFirst = false) => {
  const responsibilities = role.responsibilities.map(item => `<li>${e(item)}</li>`);
  const projects = role.projects.map(project => `<li class="project-point"><strong>${e(project.name)}</strong> — ${e(project.points[0])}${bulletList(project.points.slice(1))}</li>`);
  const items = projectsFirst ? [...projects, ...responsibilities] : [...responsibilities, ...projects];
  return items.length ? `<ul>${items.join('')}</ul>` : '';
};

export function renderResumeHtml(resume: ResumeView, draft = false) {
  const contacts = [
    resume.location ? e(resume.location) : '',
    resume.email ? `<a href="mailto:${e(resume.email)}">${e(resume.email)}</a>` : '',
    resume.phone ? e(resume.phone) : '',
    ...resume.links.map(link => `<a href="${e(link.url)}">${e(link.label)}</a>`),
  ].filter(Boolean);
  const institutions = [...new Set(resume.education.map(item => item.institution))];
  const education = institutions.map(institution => `<div class="education"><strong>${e(institution)}</strong>${resume.education.filter(item => item.institution === institution).map(item => {
    const gpa = item.details.find(detail => detail.startsWith('GPA '));
    const degree = gpa
      ? `<div class="row"><span>${e(item.credential)}</span><span class="education-date">${e(gpa)}${item.dateLabel ? ` · <time>${e(item.dateLabel)}</time>` : ''}</span></div>`
      : row(e(item.credential), item.dateLabel);
    return `${degree}${item.details.filter(detail => detail !== gpa).map(detail => `<div>${e(detail)}</div>`).join('')}`;
  }).join('')}</div>`).join('');
  const publications = resume.publications.map(item => `<p class="item citation">${citationAuthors(item.authors).map(author => e(author.separator) + (author.name === resume.name ? `<strong>${e(author.label)}</strong>` : e(author.label))).join('')}. “${item.url ? `<a href="${e(item.url)}">${e(item.title)}</a>` : e(item.title)}.” <em>${e(item.venue)}</em>, ${e(citationDetails(item))}</p>`).join('');
  const research = resume.research.map(item => `<div class="item">${row(`<strong>${e(item.title)}</strong>`, item.period ? formatPeriod(item.period) : '')}<div>${e(item.description)}</div></div>`).join('');
  const venues = new Map<string, string[]>();
  for (const paper of resume.publications) {
    const venue = paper.venue.replace(/ \(PMLR\)$/, '');
    venues.set(venue, [...(venues.get(venue) ?? []), paper.date.slice(0, 4)]);
  }
  const publicationSummary = [...venues].map(([venue, years]) => `${venue} (${years.sort().join(', ')})`).join(', ');
  const researchSummary = new Intl.ListFormat('en').format(resume.research.map(item => item.title));
  const academicSummary = [
    researchSummary ? `<p class="item">${e(researchSummary)}.</p>` : '',
    publicationSummary ? `<p class="item">Co-authored ${resume.publications.length} ${resume.publications.length === 1 ? 'publication' : 'publications'} · ${e(publicationSummary)}.${resume.researchUrl ? ` <a href="${e(resume.researchUrl)}">Research and publications</a>` : ''}</p>` : '',
  ].join('');
  const teachingGroups = new Map<string, typeof resume.teaching>();
  for (const item of resume.teaching) {
    const heading = `${item.institution} — ${item.role}`;
    teachingGroups.set(heading, [...(teachingGroups.get(heading) ?? []), item]);
  }
  const teaching = [...teachingGroups].map(([heading, items]) => `<div class="education"><strong>${e(heading)}</strong>${items.map(item => row(e(item.course), item.terms.join(', '))).join('')}</div>`).join('');
  const achievements = resume.achievements.map(item => `<div class="item">${row(`<strong>${e(item.title)}</strong>${item.detail ? ' · ' + e(item.detail) : ''}`, item.date ? formatDate(item.date) : '')}</div>`).join('');
  const experience = resume.experience.map(company => `<article${company.preferPageBreakBefore ? ' data-preferred-page-break' : ''}><h3>${row(e(company.name) + (company.acquiredBy ? ` <span class="company-note">· Acquired by ${e(company.acquiredBy)}</span>` : ''), company.period)}</h3>${company.roles.map(role =>
    `<div class="role"><h4>${row(e(role.title), role.period === company.period ? '' : role.period)}</h4>${role.note ? `<p class="role-note">${e(role.note)}</p>` : ''}${roleList(role, company.projectsFirst)}</div>`).join('')}</article>`).join('');
  const categories = new Map<string, string[]>();
  for (const skill of resume.skills) categories.set(skill.category, [...(categories.get(skill.category) ?? []), skill.name]);
  const skills = [...categories].map(([category, names]) => `<div class="item"><strong>${e(category)}</strong> · ${e(names.join(', '))}</div>`).join('');
  const academicSections = [
    resume.summarizePublications ? section('Selected research and publications', academicSummary) : section('Publications', publications) + section('Research', research),
    section('Teaching', teaching),
  ].join('\n');
  const experienceSection = section('Experience', experience);
  const honorsSection = section('Honors and achievements', achievements);
  const skillsSection = section('Technical skills', skills);
  const orderedSections = resume.academicSectionsAfterExperience
    ? [experienceSection, skillsSection, honorsSection, academicSections] : [academicSections, experienceSection, honorsSection, skillsSection];
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${e(resume.name)} — Résumé</title>
<style>
@page { size: A4; margin: 14mm 15mm; }
* { box-sizing: border-box; }
body { font-family: Arial, Helvetica, sans-serif; font-size: 11pt; color: #171b20; line-height: 1.25; margin: 0; }
header { margin-bottom: 12pt; }
h1 { font-size: 23pt; font-weight: 700; margin: 0 0 4pt; letter-spacing: -.5pt; }
.contacts { font-size: 9.5pt; }
.contacts span + span::before { content: " · "; color: #67727a; }
a { color: #153e50; text-decoration: underline; overflow-wrap: anywhere; }
.draft { color: #775121; font-size: 9pt; font-weight: bold; margin-bottom: 4pt; }
section { margin-top: 9pt; }
h2 { font-size: 10pt; font-weight: 700; letter-spacing: .75pt; text-transform: uppercase; border-bottom: .6pt solid #a0a8ad; padding-bottom: 2pt; margin: 0 0 5pt; break-after: avoid; }
.row { display: flex; align-items: baseline; justify-content: space-between; gap: 12pt; }
.row > span { min-width: 0; }
time { font-size: 9pt; font-weight: 400; color: #3a454c; text-align: right; white-space: nowrap; }
.education-date { font-size: 9.5pt; color: #3a454c; text-align: right; white-space: nowrap; flex-shrink: 0; }
.education, .item { margin-bottom: 3pt; break-inside: avoid; }
.citation { padding-left: 10pt; text-indent: -10pt; }
article { margin-top: 8pt; }
h3 { font-size: 12pt; margin: 0 0 3pt; break-after: avoid; }
h4 { font-size: 10.5pt; margin: 0 0 2pt; font-weight: 600; break-after: avoid; }
.role { margin: 4pt 0 5pt 9pt; }
.role-note { font-size: 9.5pt; color: #3a454c; break-after: avoid; }
.company-note { font-size: 9.5pt; font-weight: 400; color: #3a454c; }
ul { margin: 2pt 0 3pt; padding-left: 15pt; }
ul ul { margin: 3pt 0 0; padding-left: 13pt; }
li { margin: 0 0 2.5pt; padding-left: 1pt; break-inside: avoid; }
.role > ul > li + .project-point { margin-top: 4pt; }
p { margin: 0; }
@media screen { body { max-width: 180mm; margin: 24px auto; padding: 12mm; } }
</style></head><body><header>${draft ? '<div class="draft">REVIEW DRAFT</div>' : ''}<h1>${e(resume.name)}</h1>
<div class="contacts">${contacts.map(value => `<span>${value}</span>`).join('')}</div></header>
${section('Education', education)}
${orderedSections.join('\n')}
</body></html>`;
}
