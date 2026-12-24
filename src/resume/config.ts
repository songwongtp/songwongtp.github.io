import { z } from 'zod';
import { readYaml, contributions } from '../data/load.ts';
import { id, review, type CareerData } from '../data/schema.ts';

const reference = z.string().regex(/^[a-z0-9-]+\.[a-z0-9-]+$/);
const selection = z.strictObject({
  company: id,
  roles: z.array(id).min(1).optional(),
  contributions: z.array(reference).optional(),
  responsibilities: z.array(reference).optional(),
  projectsFirst: z.boolean().optional(),
  preferPageBreakBefore: z.boolean().optional(),
});
export const resumeSchema = z.strictObject({
  id, name: z.string().min(1), review,
  experience: z.array(selection), skills: z.array(id),
  education: z.boolean().default(true),
  achievements: z.union([z.boolean(), z.array(id)]).default(true),
  publications: z.union([z.boolean(), z.literal('summary')]).default(true),
  research: z.array(id).default([]),
  teaching: z.boolean().default(false),
  academicSectionsAfterExperience: z.boolean().default(false),
  wording: z.record(reference, z.string().trim().min(1)).default({}),
});
export const contactSchema = z.strictObject({
  email: z.email().optional(), phone: z.string().min(1).optional(),
  location: z.string().min(1).optional(),
  links: z.array(z.strictObject({ label: z.string().min(1), url: z.url().refine(s => /^https?:\/\//i.test(s)) })).default([]),
});
export type ResumeConfig = z.infer<typeof resumeSchema>;
export type Contact = z.infer<typeof contactSchema>;

export function readResume(file: string): ResumeConfig {
  return resumeSchema.parse(readYaml(file));
}

export function validateResume(data: CareerData, config: ResumeConfig, allowUnreviewed = false) {
  if (!allowUnreviewed && config.review !== 'reviewed') throw new Error('Résumé requires review: ' + config.id);
  const refs = contributions(data);
  const selected = new Set<string>();
  const selectedCompanies = new Set<string>();
  for (const entry of config.experience) {
    if (selectedCompanies.has(entry.company)) throw new Error('Duplicate résumé company: ' + entry.company);
    selectedCompanies.add(entry.company);
    const company = data.experience.find(c => c.id === entry.company);
    if (!company) throw new Error('Unknown résumé company: ' + entry.company);
    const roles = entry.roles ?? company.roles.map(r => r.id);
    if (new Set(roles).size !== roles.length || roles.some(role => !company.roles.some(r => r.id === role))) throw new Error('Invalid résumé role selection: ' + entry.company);
    const eligible = [...refs].filter(([, ref]) => ref.contribution.roles.some(r => r.company === entry.company && roles.includes(r.role))).map(([key]) => key);
    for (const key of entry.contributions ?? eligible) {
      if (!eligible.includes(key) || selected.has(key)) throw new Error('Invalid or duplicate résumé contribution: ' + key);
      selected.add(key);
    }
    const eligibleResponsibilities = company.roles.filter(r => roles.includes(r.id)).flatMap(role => role.responsibilities.map(r => role.id + '.' + r.id));
    if (entry.responsibilities && (new Set(entry.responsibilities).size !== entry.responsibilities.length || entry.responsibilities.some(r => !eligibleResponsibilities.includes(r)))) throw new Error('Invalid résumé responsibility selection: ' + entry.company);
  }
  if (new Set(config.skills).size !== config.skills.length || config.skills.some(key => !data.skills.some(skill => skill.id === key))) throw new Error('Invalid or duplicate résumé skill');
  if (new Set(config.research).size !== config.research.length || config.research.some(key => !data.research.some(item => item.id === key))) throw new Error('Invalid or duplicate résumé research');
  if (Array.isArray(config.achievements) && (new Set(config.achievements).size !== config.achievements.length || config.achievements.some(key => !data.achievements.some(item => item.id === key)))) throw new Error('Invalid or duplicate résumé achievement');
  for (const key of Object.keys(config.wording)) if (!selected.has(key)) throw new Error('Tailored wording refers to a contribution outside the selection: ' + key);
  return [...selected];
}
