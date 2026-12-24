import test from 'node:test';
import assert from 'node:assert/strict';
import { dateBounds, period, publicationSchema, researchSchema, teachingSchema, type CareerData } from '../src/data/schema.ts';
import { validateCareerData, loadCareerData, root, orderProjectsByCareer, formatPeriod, hasResumeDownload, portfolioProjects, contributions } from '../src/data/load.ts';
import { resumeSchema, validateResume } from '../src/resume/config.ts';
import { composeResume } from '../src/resume/compose.ts';
import { renderResumeHtml } from '../src/resume/html.ts';
import { join } from 'node:path';

const example = (): CareerData => ({
  profile: { id:'sample', name:'Example Engineer', summary:'Sample', review:'reviewed', links:[] },
  experience: [{ id:'company', name:'Company', period:{start:'2020',approximate:true}, relationships:[], review:'reviewed', roles:[
    {id:'developer',title:'Developer',period:{start:'2020-03',approximate:true},review:'reviewed',responsibilities:[]}
  ] }],
  projects: [{ id:'project', name:'Example project', description:'Sample', review:'reviewed', order:100, references:[], screenshots:[], technologies:['go'], contributions:[
    {id:'work',summary:'Implemented a sample feature.',roles:[{company:'company',role:'developer'}],technologies:['go'],details:[],tags:[],references:[],review:'reviewed'}
  ] }],
  education:[],coursework:[],achievements:[],publications:[],research:[],teaching:[],skills:[{id:'go',name:'Go',category:'Languages',review:'reviewed'}]
});
const selection = () => resumeSchema.parse({ id:'backend',name:'Backend',review:'reviewed',experience:[{company:'company',contributions:['project.work']}],skills:['go'] });
test('preserves partial-date precision and detects invalid dates and ranges', () => {
  assert.deepEqual(dateBounds('2024-02'), ['2024-02-01','2024-02-29']);
  assert.throws(()=>dateBounds('2023-02-29'));
  assert.equal(period.safeParse({start:'2025-05',end:'2025-04'}).success,false);
  assert.equal(period.safeParse({start:'2025-05',end:'2025',approximate:true}).success,true);
  assert.equal(formatPeriod(period.parse({start:'2024-07',end:'2025-03',approximate:true})), 'Jul 2024 – Mar 2025');
});
test('validates references, duplicate IDs and unreviewed data', () => {
  const data=example();
  validateCareerData(data);
  data.projects[0].contributions[0].roles[0].role='missing';
  assert.throws(()=>validateCareerData(data), /Unknown role/);
  const duplicates=example(); duplicates.skills.push(duplicates.skills[0]);
  assert.throws(()=>validateCareerData(duplicates), /Duplicate ID/);
  const pending=example(); pending.profile.review='needs-review';
  assert.throws(()=>validateCareerData(pending), /Unreviewed/);
  assert.deepEqual(validateCareerData(pending,true), ['sample']);
});
test('validates contribution selection and renders escaped wording with no name tagline', () => {
  const data=example(); const config=selection();
  data.profile.website = 'https://example.com/';
  data.profile.resumeDownload = false;
  assert.equal(hasResumeDownload(data.profile), false);
  assert.deepEqual(validateResume(data,config),['project.work']);
  config.wording={'project.work':'Tailored <text> & details'};
  const composed=composeResume(data,config,{email:'sample@example.com',links:[]});
  const html=renderResumeHtml(composed);
  assert.match(html,/Tailored &lt;text&gt; &amp; details/);
  assert.match(html,/mailto:sample@example.com/);
  assert.match(html, /href="https:\/\/example\.com\/">example\.com<\/a>/);
  assert.match(html,/<h1>Example Engineer<\/h1>/);
  assert.throws(()=>validateResume(data,{...config,wording:{'project.invalid':'Invalid'}}),/outside the selection/);
  assert.throws(()=>validateResume(data,{...config,review:'needs-review'}),/requires review/);
});
test('repository default content works independently',()=> {
  assert.ok(loadCareerData(join(root,'content'),false).profile.name);
});
test('renders coauthored citations and selected research in a résumé', () => {
  const data = example();
  data.education.push({id:'degree',institution:'University',credential:'Master of Science',date:'2021-05',details:['GPA 3.95/4.00','Honors'],review:'reviewed'});
  const paper = publicationSchema.parse({ id:'paper', title:'Sample paper', authors:['First Author', data.profile.name], venue:'Conference', date:'2022', locator:'pp. 1–5', review:'reviewed' });
  data.publications.push(paper, { ...paper, id:'acknowledged', title:'Acknowledged paper', authors:['First Author'], credit:'acknowledged' });
  data.research.push(researchSchema.parse({ id:'thesis', title:'Sample thesis', institution:'University', kind:'thesis', description:'Research summary.', publications:['paper'], review:'reviewed' }));
  data.teaching.push(teachingSchema.parse({id:'course',institution:'University',course:'Sample course',terms:['Spring 2021'],review:'reviewed'}),
    teachingSchema.parse({id:'lab',institution:'University',course:'Sample lab',role:'Lab Assistant',terms:['Fall 2020'],review:'reviewed'}));
  data.achievements.push({id:'award',title:'Sample award',review:'reviewed'});
  validateCareerData(data);
  const config = { ...selection(), research:['thesis'], teaching:true };
  const html = renderResumeHtml(composeResume(data, config));
  assert.match(html, /Master of Science<\/span><span class="education-date">GPA 3\.95\/4\.00 · <time>May 2021<\/time>/);
  assert.match(html, /<div>Honors<\/div>/);
  assert.match(html, /F\. Author and <strong>E\. Engineer<\/strong>\. “Sample paper\.” <em>Conference<\/em>, 2022, pp\. 1–5\./);
  assert.match(html, /Sample thesis/);
  assert.match(html, /<strong>University — Teaching Assistant<\/strong><div class="row"><span>Sample course<\/span>/);
  assert.match(html, /<strong>University — Lab Assistant<\/strong><div class="row"><span>Sample lab<\/span>/);
  assert.doesNotMatch(html, /Acknowledged paper/);
  assert.ok(html.indexOf('<h2>Publications</h2>') < html.indexOf('<h2>Experience</h2>'));
  const reordered = renderResumeHtml(composeResume(data, { ...config, academicSectionsAfterExperience:true }));
  for (const heading of ['Publications', 'Research', 'Teaching']) {
    assert.ok(reordered.indexOf('<h2>Experience</h2>') < reordered.indexOf(`<h2>${heading}</h2>`));
    assert.ok(reordered.indexOf('<h2>Honors and achievements</h2>') < reordered.indexOf(`<h2>${heading}</h2>`));
  }
  data.profile.website = 'https://example.com/';
  const compact = renderResumeHtml(composeResume(data, { ...config, publications:'summary', academicSectionsAfterExperience:true }));
  assert.match(compact, /Co-authored 1 publication · Conference \(2022\)\./);
  assert.match(compact, /href="https:\/\/example\.com\/#research"/);
  assert.match(compact, /Sample thesis\./);
  assert.doesNotMatch(compact, /Sample paper|Acknowledged paper|Research summary\./);
  assert.ok(compact.indexOf('<h2>Technical skills</h2>') < compact.indexOf('<h2>Honors and achievements</h2>'));
  assert.throws(() => validateResume(data, { ...config, research:['missing'] }), /résumé research/);
});
test('rejects broken case-study routes and heading anchors', () => {
  const data = example();
  data.projects[0].caseStudy = '## Design choices\n[Valid](#design-choices)';
  const image = { file: 'screen.png', alt: 'Example', caption: 'Example', source: { label: 'Project', url: 'https://example.com' }, section: 'design-choices', review: 'reviewed' as const };
  data.projects[0].screenshots.push(image);
  validateCareerData(data);
  image.section = 'missing';
  assert.throws(() => validateCareerData(data), /Unknown case study section/);
  image.section = 'design-choices';
  data.projects[0].caseStudy += '\n[Missing](#other)';
  assert.throws(() => validateCareerData(data), /Invalid internal link/);
});
test('retains hidden independent projects in career data but excludes them from the portfolio', () => {
  const data = example();
  const project = data.projects[0];
  data.projects.push({ ...project, id: 'independent', portfolioVisible: false,
    contributions: [{ ...project.contributions[0], roles: [] }] });
  validateCareerData(data);
  assert.deepEqual(portfolioProjects(data).map(item => item.id), ['project']);
  assert.ok(contributions(data).has('independent.work'));
  project.caseStudy = '[Hidden project](/projects/independent/)';
  assert.throws(() => validateCareerData(data), /Invalid internal link/);
});
test('validates featured project order and visibility', () => {
  const data = example();
  const project = data.projects[0];
  project.feature = { order: 1, title: 'Selected work', summary: 'Summary' };
  project.caseStudy = '[Selected projects](/#projects-selected)';
  validateCareerData(data);
  project.feature.outcomeContribution = 'work';
  assert.throws(() => validateCareerData(data), /Unknown featured outcome contribution/);
  project.contributions[0].outcome = 'Documented outcome.';
  validateCareerData(data);
  data.projects.push({ ...project, id: 'second' });
  assert.throws(() => validateCareerData(data), /Duplicate featured project order/);
  data.projects[1].portfolioVisible = false;
  assert.throws(() => validateCareerData(data), /Hidden project cannot be featured/);
});
test('validates links to teaching and research disclosures', () => {
  const data = example();
  data.teaching.push(teachingSchema.parse({ id: 'course', institution: 'University', course: 'Sample course', terms: ['Spring 2021'], review: 'reviewed' }));
  data.projects[0].caseStudy = '[Education](/#education) [Teaching](/#teaching)';
  validateCareerData(data);
  data.projects[0].caseStudy += ' [Research](/#research)';
  assert.throws(() => validateCareerData(data), /Invalid internal link/);
  data.research.push(researchSchema.parse({ id: 'thesis', title: 'Sample thesis', institution: 'University', kind: 'thesis', description: 'Research summary.', review: 'reviewed' }));
  data.projects[0].caseStudy += ' [Research projects](/#research-projects)';
  validateCareerData(data);
});
test('assigns a shared contribution to its principal selected role only', () => {
  const data = example();
  data.experience[0].roles.push({ ...data.experience[0].roles[0], id: 'lead', title: 'Lead' });
  data.projects[0].contributions[0].roles.push({ company: 'company', role: 'lead' });
  const config = selection();
  config.experience[0].roles = ['lead', 'developer'];
  const composed = composeResume(data, config);
  assert.deepEqual(composed.experience[0].roles.map(role => role.projects.length), [0,1]);
});
test('groups selected contributions under their project name', () => {
  const data = example();
  data.projects[0].contributions.push({ ...data.projects[0].contributions[0], id:'tests', summary:'Added regression tests.' });
  const config = selection();
  config.experience[0].contributions = ['project.work', 'project.tests'];
  const composed = composeResume(data, config);
  assert.deepEqual(composed.experience[0].roles[0].projects, [{ name:'Example project', points:['Implemented a sample feature.', 'Added regression tests.'] }]);
  const html = renderResumeHtml(composed);
  assert.equal((html.match(/<strong>Example project<\/strong>/g) ?? []).length, 1);
  assert.match(html, /<li>Added regression tests\.<\/li>/);
});
test('supports an opt-in project-first order and preferred company page break', () => {
  const data = example();
  data.experience[0].roles[0].responsibilities.push({ id:'review', summary:'Reviewed work.', review:'reviewed' });
  const config = selection();
  const standard = renderResumeHtml(composeResume(data, config));
  assert.ok(standard.indexOf('Reviewed work.') < standard.indexOf('Implemented a sample feature.'));
  assert.doesNotMatch(standard, /data-preferred-page-break/);
  config.experience[0].projectsFirst = true;
  config.experience[0].preferPageBreakBefore = true;
  const adjusted = renderResumeHtml(composeResume(data, config));
  assert.ok(adjusted.indexOf('Implemented a sample feature.') < adjusted.indexOf('Reviewed work.'));
  assert.match(adjusted, /<article data-preferred-page-break>/);
});
test('groups consecutive roles without losing role transitions or project contributions', () => {
  const data = example();
  const developer = data.experience[0].roles[0];
  developer.group = 'engineering';
  developer.period.end = '2021-07';
  data.experience[0].roles.unshift({ ...developer, id:'lead', title:'Lead', period:{ start:'2021-07', approximate:false } });
  data.projects[0].contributions.push({ ...data.projects[0].contributions[0], id:'lead-work', summary:'Reviewed engineering changes.', roles:[{company:'company',role:'lead'}] });
  const config = selection();
  config.experience[0].contributions = ['project.lead-work', 'project.work'];
  const [group] = composeResume(data, config).experience[0].roles;
  assert.equal(group.title, 'Lead');
  assert.equal(group.period, 'Jul 2021 – Present');
  assert.equal(group.note, '(Previously Developer Mar 2020 – Jul 2021)');
  assert.deepEqual(group.projects, [{ name:'Example project', points:['Reviewed engineering changes.', 'Implemented a sample feature.'] }]);
  config.experience[0].roles = ['developer'];
  config.experience[0].contributions = ['project.work'];
  const [single] = composeResume(data, config).experience[0].roles;
  assert.equal(single.title, 'Developer');
  assert.equal(single.period, 'Mar 2020 – Jul 2021');
  assert.equal(single.note, '');
});
test('orders projects by career origin and recent authored work', () => {
  const data = example();
  const current = data.projects[0];
  current.latestContribution = '2025-04';
  data.experience.push({ ...data.experience[0], id: 'former', name: 'Former Company', period: { start: '2018', approximate: true } });
  const recent = { ...current, id: 'recent', latestContribution: '2025-10' };
  const inherited = { ...current, id: 'inherited', latestContribution: '2025-12', contributions: [{ ...current.contributions[0], roles: [{ company: 'former', role: 'developer' }, { company: 'company', role: 'developer' }] }] };
  data.projects.push(inherited, recent);
  assert.deepEqual(orderProjectsByCareer(data).map(project => project.id), ['recent', 'project', 'inherited']);
});
