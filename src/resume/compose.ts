import { contributions, formatDate, formatPeriod, groupRoles } from '../data/load.ts';
import type { CareerData } from '../data/schema.ts';
import { validateResume, type Contact, type ResumeConfig } from './config.ts';

export function composeResume(data: CareerData, config: ResumeConfig, contact?: Contact, allowUnreviewed = false) {
  const selected = validateResume(data, config, allowUnreviewed);
  const refs = contributions(data);
  const experience = config.experience.map(entry => {
    const company = data.experience.find(value => value.id === entry.company)!;
    const roles = (entry.roles ?? company.roles.map(role => role.id)).map(id => company.roles.find(role => role.id === id)!);
    const entrySelected = entry.contributions ?? selected.filter(key =>
      refs.get(key)!.contribution.roles.some(ref => ref.company === company.id && roles.some(role => role.id === ref.role)));
    return {
      name: company.name,
      period: formatPeriod(company.period),
      acquiredBy: data.experience.find(other => company.relationships.some(relation => relation.type === 'acquired-by' && relation.company === other.id))?.name,
      projectsFirst: entry.projectsFirst,
      preferPageBreakBefore: entry.preferPageBreakBefore,
      roles: groupRoles(roles).map(group => {
        const responsibilities = group.roles.flatMap(role => role.responsibilities
          .filter(value => !entry.responsibilities || entry.responsibilities.includes(role.id + '.' + value.id))
          .map(value => value.summary));
        const projects = new Map<string, { name: string; points: string[] }>();
        for (const key of entrySelected) {
          const item = refs.get(key)!;
          const primaryRole = item.contribution.roles.find(ref => ref.company === company.id && roles.some(candidate => candidate.id === ref.role));
          if (!group.roles.some(role => role.id === primaryRole?.role)) continue;
          const project = projects.get(item.project.id) ?? { name: item.project.name, points: [] };
          project.points.push(config.wording[key] ?? item.contribution.summary);
          projects.set(item.project.id, project);
        }
        return { title: group.title, period: group.period, note: group.note, responsibilities, projects: [...projects.values()] };
      }),
    };
  });
  const website = data.profile.website ? [{ label: new URL(data.profile.website).host, url: data.profile.website }] : [];
  return {
    name: data.profile.name,
    location: contact?.location ?? data.profile.location,
    email: contact?.email, phone: contact?.phone,
    links: [...website, ...data.profile.links, ...(contact?.links ?? [])].filter((link, i, links) => links.findIndex(other => other.url === link.url) === i),
    education: config.education ? data.education.map(item => ({ ...item, dateLabel: item.date ? formatDate(item.date) : '' })) : [],
    publications: config.publications ? data.publications.filter(item => item.credit === 'coauthor') : [],
    summarizePublications: config.publications === 'summary',
    researchUrl: data.profile.website ? new URL('#research', data.profile.website).href : undefined,
    research: config.research.map(key => data.research.find(item => item.id === key)!),
    teaching: config.teaching ? data.teaching : [],
    academicSectionsAfterExperience: config.academicSectionsAfterExperience,
    achievements: Array.isArray(config.achievements) ? config.achievements.map(key => data.achievements.find(item => item.id === key)!) : config.achievements ? data.achievements : [],
    experience,
    skills: config.skills.map(key => data.skills.find(skill => skill.id === key)!),
    selectedContributionIds: selected,
  };
}
export type ResumeView = ReturnType<typeof composeResume>;
