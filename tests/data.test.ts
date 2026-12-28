import test from 'node:test';
import assert from 'node:assert/strict';
import { dateBounds, period, researchSchema, teachingSchema, type CareerData } from '../src/data/schema.ts';
import { validateCareerData, loadCareerData, root, orderProjectsByCareer, formatPeriod, portfolioProjects, featuredProjects, contributions } from '../src/data/load.ts';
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
test('repository default content works independently',()=> {
  const { profile } = loadCareerData(join(root,'content'),false);
  assert.ok(profile.name);
  assert.deepEqual(profile.links.map(link => [link.label, link.url]), [
    ['GitHub', 'https://github.com/songwongtp'], ['LinkedIn', 'https://www.linkedin.com/in/songwong'],
  ]);
});
test('PageBites internship is a reviewed experience entry without project contributions', () => {
  const data = loadCareerData(join(root, 'content'), false);
  const company = data.experience.find(item => item.id === 'pagebites')!;
  assert.equal(company.name, 'PageBites, Inc.');
  assert.equal(formatPeriod(company.period), 'Jun 2018 – Aug 2018');
  assert.equal(company.review, 'reviewed');
  assert.equal(company.roles.length, 1);
  const role = company.roles[0];
  assert.equal(role.title, 'Software Engineering Intern');
  assert.equal(formatPeriod(role.period), formatPeriod(company.period));
  assert.equal(role.review, 'reviewed');
  assert.equal(role.summary, 'I spent a summer in Palo Alto building Android features for imo, a messaging app, including file sharing and a download manager. I also worked on a neural network that detects inappropriate content in live streams.');
  assert.deepEqual(role.responsibilities, []);
  assert.ok(data.projects.every(project => project.contributions.every(contribution => contribution.roles.every(ref => ref.company !== company.id))));
});
test('Deposit case study keeps the CI comparisons before the final reflection', () => {
  const study = loadCareerData(join(root, 'content'), false).projects.find(project => project.id === 'transaction-workflows')!.caseStudy!;
  const headings = [...study.matchAll(/^## (.+)$/gm)].map(match => match[1]);
  assert.deepEqual(headings, [
    'As simple as an exchange deposit',
    'Did the transfer go through?',
    'One account in order, many accounts at once',
    'The database has to match what really happened',
    'What kept breaking',
    'Why database setup slowed CI',
    'What I’d do differently',
  ]);
  assert.match(study, /\[Router API\]\(\/projects\/routing-api\/\)/);
  assert.match(study, /Five kinds of failure kept coming back after launch/);
  const ci = study.split('## Why database setup slowed CI')[1].split('## What I’d do differently')[0];
  assert.match(ci, /\| Local benchmark \| Full suite with race detection \| 55% \|/);
  assert.match(ci, /\| Local benchmark \| Store test suite \| 75% \|/);
  assert.match(ci, /\| Team CI changes \| Median feedback time for the full suite on the main branch \| 52% \|/);
  assert.match(ci, /\| Team CI changes \| PR workflow turnaround for changed packages \| 71% \|/);
});
test('Router API describes extending Skip Go with distinct route legs and links to the API docs', () => {
  const project = loadCareerData(join(root, 'content'), false).projects.find(item => item.id === 'routing-api')!;
  assert.equal(project.feature?.title, 'The API behind Initia’s wallet kit');
  assert.equal(project.feature?.summary, 'It finds routes between blockchains, including the ones an existing API didn’t cover.');
  assert.ok(project.references.some(reference => reference.label === 'API docs' && reference.url === 'https://docs.initia.xyz/api-reference/router-api/introduction'));
  assert.ok(project.references.some(reference => reference.label === 'InterwovenKit' && reference.url === 'https://github.com/initia-labs/interwovenkit'));
  assert.ok(project.references.some(reference => reference.label === 'Registry pull request' && reference.url === 'https://github.com/initia-labs/initia-registry/pull/610'));
  assert.match(project.caseStudy ?? '', /uses Router API by default for bridge\s+transfers and for sending NFTs/);
  assert.match(project.caseStudy ?? '', /## One small file instead of 11[\s\S]+one request instead of 11, or 91% fewer\.[\s\S]+## When a request fails/);
  assert.match(project.caseStudy ?? '', /frontend submits the transaction separately/);
  assert.match(project.contributions.find(contribution => contribution.id === 'provider-resilience')!.summary, /timeouts and limited retries/);
  const copy = [project.description, project.feature?.summary, project.caseStudy, ...project.contributions.flatMap(contribution => [contribution.summary, ...contribution.details])].join('\n');
  assert.doesNotMatch(copy, /fallback|compar(?:e|es|ing|ison) .*providers/i);
});
test('Core Indexer credits processor design and cache replacement, keeping paging as a future lesson', () => {
  const project = loadCareerData(join(root, 'content'), false).projects.find(item => item.id === 'core-indexer')!;
  assert.deepEqual(project.contributions.map(contribution => contribution.id), ['event-processing', 'cache-and-pagination']);
  assert.equal(project.feature?.summary, 'Some responses were far bigger than others, so I limited the cache by bytes instead of entries.');
  assert.ok(project.references.some(reference => reference.label === 'Cache pull request' && reference.url === 'https://github.com/initia-labs/core-indexer/pull/209'));
  const headings = [...project.caseStudy!.matchAll(/^## (.+)$/gm)].map(match => match[1]);
  assert.deepEqual(headings, ['One processor per module', 'The cache counted entries, not size', 'What I’d do differently']);
  assert.match(project.caseStudy!, /I’d use a cursor that points to the last record instead/);
  assert.match(project.caseStudy!, /We watched it closely for a week after deploying and saw no more spikes\./);
  assert.equal(project.contributions.find(contribution => contribution.id === 'cache-and-pagination')!.outcome, 'We watched the API closely for a week after deploying and saw no more spikes.');
  const copy = [project.feature?.summary, project.caseStudy, ...project.contributions.flatMap(contribution => [contribution.summary, contribution.outcome])].join('\n');
  assert.doesNotMatch(copy, /SQL pagination|moved pagination|concurrent upstream|upstream concurrency/i);
});
test('OWASM retains the block-time contribution ID and credits turning an existing VRF proof of concept into runtime code', () => {
  const data = loadCareerData(join(root, 'content'), false);
  const project = data.projects.find(item => item.id === 'owasm')!;
  assert.deepEqual(project.contributions.map(contribution => contribution.id), ['execution-telemetry', 'vrf-runtime']);
  assert.match(project.contributions[0].summary, /block time of preparation and execution/);
  assert.match(project.contributions[1].summary, /Turned another senior engineer’s ECVRF verification proof of concept into tested Rust code/);
  assert.deepEqual([...project.caseStudy!.matchAll(/^## (.+)$/gm)].map(match => match[1]), ['Letting scripts read the time', 'From proof of concept to runtime']);
  assert.match(project.caseStudy!, /Another senior engineer wrote a proof of concept for the verification/);
  assert.match(project.caseStudy!, /I planned and communicated the timeline for this work too\./);
  const copy = [project.caseStudy, ...project.contributions.flatMap(contribution => [contribution.summary, ...contribution.details, ...contribution.tags])].join(' ');
  assert.doesNotMatch(copy, /timings|telemetry|instrumentation|observability|spends its time|first version of (?:the )?ECVRF/i);
  assert.match(data.projects.find(item => item.id === 'bandchain')!.caseStudy!, /added functions for reading block times and turned a teammate’s VRF proof of concept into tested runtime code/);
});
test('Nebula credits extending existing reward tests', () => {
  const data = loadCareerData(join(root, 'content'), false);
  const project = data.projects.find(item => item.id === 'nebula')!;
  assert.match(project.contributions.find(contribution => contribution.id === 'rewards-correctness')!.summary, /extended the tests to cover it/);
  assert.match(project.caseStudy!, /extending the tests to cover it/);
  assert.match(data.experience.find(company => company.id === 'terraform-labs')!.roles[0].summary!, /extending the tests to cover it/);
});
test('selected public project links include the merged personal pull-request lists', () => {
  const data = loadCareerData(join(root, 'content'), false);
  for (const [id, repository] of [['celatone', 'alleslabs/celatone-frontend'], ['core-indexer', 'initia-labs/core-indexer'], ['rollytics', 'initia-labs/rollytics']]) {
    const project = data.projects.find(item => item.id === id)!;
    assert.ok(project.references.some(reference => reference.label === 'My pull requests' && reference.url === `https://github.com/${repository}/pulls?q=is%3Apr+is%3Amerged+author%3Asongwongtp`));
  }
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
test('the six featured projects have approved pictures in the intended order', () => {
  const featured = featuredProjects(loadCareerData(join(root, 'content'), false));
  assert.deepEqual(featured.map(project => [project.id, project.feature?.picture]), [
    ['transaction-workflows', 'deposit.svg'],
    ['routing-api', 'router-api.svg'],
    ['core-indexer', 'core-indexer.svg'],
    ['anvil', 'anvil.svg'],
    ['celatone', 'celatone.svg'],
    ['multisig', 'multisig.svg'],
  ]);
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
  project.feature.picture = 'missing-feature-picture.svg';
  assert.throws(() => validateCareerData(data), /Missing featured project picture/);
  delete project.feature.picture;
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

test('contract verification retains its route, while Airdrop is hidden and infrastructure skills are scoped', () => {
  const data = loadCareerData(join(root, 'content'), false);
  const verification = data.projects.find(project => project.id === 'celatone-core')!;
  assert.equal(verification.name, 'Contract Verification');
  assert.match(verification.contributions.find(item => item.id === 'wasm-verification')!.summary, /end to end/);
  assert.equal(data.projects.find(project => project.id === 'airdrop')!.portfolioVisible, false);
  assert.ok(!portfolioProjects(data).some(project => project.id === 'airdrop'));
  const infrastructure = data.skills.filter(skill => skill.category === 'Infrastructure').map(skill => skill.id);
  assert.deepEqual(infrastructure, ['argo-cd', 'gcp', 'terraform']);
  assert.ok(!data.skills.some(skill => ['docker','kubernetes','helm'].includes(skill.id)));
  const anvil = data.projects.find(project => project.id === 'anvil')!;
  assert.ok(![...anvil.technologies, ...anvil.contributions.flatMap(item => item.technologies)].includes('kubernetes'));
});


test('Band Protocol includes the confirmed part-time start and upstream relayer fix', () => {
  const data = loadCareerData(join(root, 'content'), false);
  const company = data.experience.find(item => item.id === 'band-protocol')!;
  assert.equal(formatPeriod(company.period), 'Mar 2021 – Feb 2022');
  assert.equal(formatPeriod(company.roles[0].period), 'Mar 2021 – Feb 2022');
  assert.match(company.roles[0].summary ?? '', /I started part-time in March 2021 while finishing my master's\./);
  const relayer = data.projects.find(item => item.id === 'band-relayer')!;
  assert.equal(relayer.name, 'BandChain IBC Relayer');
  assert.ok(relayer.references.some(reference => reference.label === 'Merged fix in cosmos/relayer' && reference.url === 'https://github.com/cosmos/relayer/pull/490'));
  assert.doesNotMatch(relayer.caseStudy!, /delegated/);
  assert.match(relayer.caseStudy!, /The original relayer only searched transactions, so it missed\s+them\. I added a second search through the block's events/);
  assert.ok(relayer.contributions.every(contribution => contribution.details.every(detail => !detail.includes('delegated'))));
  const bandchain = data.projects.find(item => item.id === 'bandchain')!;
  assert.equal(bandchain.contributions.find(contribution => contribution.id === 'price-relayer-design')?.summary,
    'Designed a new version of the live service that relays BandChain prices to EVM networks, wrote the first skeleton and delegated tasks to a junior engineer.');
  assert.match(bandchain.caseStudy!, /## Sending prices to EVM networks[\s\S]*Band already had a live service[\s\S]*structure of a new version[\s\S]*delegated the rest to a junior engineer[\s\S]*## Related projects/);
});
