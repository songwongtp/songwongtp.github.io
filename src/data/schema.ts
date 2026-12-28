import { z } from 'zod';

export const id = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
export const review = z.enum(['reviewed', 'needs-review']).default('needs-review');
const text = z.string().trim().min(1);
const url = z.url().refine(value => /^https?:\/\//i.test(value), 'Use an HTTP(S) URL');

export function dateBounds(value: string): [string, string] {
  const [year, month, day] = value.split('-').map(Number);
  const last = month ? new Date(Date.UTC(year, month, 0)).getUTCDate() : 31;
  if (!/^\d{4}(?:-\d{2}(?:-\d{2})?)?$/.test(value) || year < 1000 ||
      (month !== undefined && (month < 1 || month > 12)) ||
      (day !== undefined && (day < 1 || day > last))) {
    throw new Error('Invalid date: ' + value);
  }
  const y = String(year);
  const m = (n: number) => String(n).padStart(2, '0');
  return [y + '-' + m(month ?? 1) + '-' + m(day ?? 1),
    y + '-' + m(month ?? 12) + '-' + m(day ?? last)];
}

const date = text.refine(value => {
  try { dateBounds(value); return true; } catch { return false; }
}, 'Use a valid YYYY, YYYY-MM or YYYY-MM-DD date');

export const period = z.strictObject({
  start: date,
  end: date.optional(),
  approximate: z.boolean().default(false),
}).refine(value => !value.end || dateBounds(value.start)[0] <= dateBounds(value.end)[1], 'Period ends before it starts');

const link = z.strictObject({ label: text, url });
const roleRef = z.strictObject({ company: id, role: id });
const responsibility = z.strictObject({ id, summary: text, review });
const role = z.strictObject({
  id, title: text, period, review, group: id.optional(),
  summary: text.optional(),
  responsibilities: z.array(responsibility).default([]),
});

export const profileSchema = z.strictObject({
  id, name: text, headline: text.optional(), summary: text, location: text.optional(),
  website: url.optional(),
  links: z.array(link).default([]), review,
});

export const companySchema = z.strictObject({
  id, name: text, period, review,
  relationships: z.array(z.strictObject({
    type: z.enum(['spin-off', 'acquired-by']), company: id,
  })).default([]),
  roles: z.array(role).min(1),
});

const contributionSchema = z.strictObject({
  id, summary: text, details: z.array(text).default([]),
  roles: z.array(roleRef),
  technologies: z.array(id).default([]),
  tags: z.array(text).default([]),
  outcome: text.optional(),
  references: z.array(link).default([]),
  review,
});

export const projectSchema = z.strictObject({
  id, name: text, description: text, period: period.optional(), review, order: z.number().int().nonnegative().default(100),
  portfolioVisible: z.boolean().optional(),
  feature: z.strictObject({ order: z.number().int().nonnegative(), title: text, summary: text, outcomeContribution: id.optional(), picture: z.string().regex(/^[a-z0-9][a-z0-9-]*\.svg$/).optional() }).optional(),
  portfolioArea: z.enum(['backend', 'frontend']).optional(),
  latestContribution: date.optional(),
  technologies: z.array(id).default([]),
  contributions: z.array(contributionSchema).default([]),
  references: z.array(link).default([]),
  screenshots: z.array(z.strictObject({
    file: z.string().regex(/^[a-z0-9][a-z0-9-]*\.(?:png|jpg|jpeg|webp)$/),
    alt: text, caption: text, source: link, section: text.optional(), review,
  })).default([]),
});

export const educationSchema = z.strictObject({
  id, institution: text, credential: text, date: date.optional(),
  details: z.array(text).default([]), review,
});
export const courseworkSchema = z.strictObject({
  id, institution: text, program: text.optional(), courses: z.array(text).min(1), review,
});

export const achievementSchema = z.strictObject({
  id, title: text, date: date.optional(), detail: text.optional(), description: text.optional(), reference: link.optional(), review,
});
export const publicationSchema = z.strictObject({
  id, title: text, authors: z.array(text).min(1), venue: text, date,
  locator: text.optional(), url: url.optional(),
  credit: z.enum(['coauthor', 'acknowledged']).default('coauthor'),
  creditNote: text.optional(), review,
});
export const researchSchema = z.strictObject({
  id, title: text, institution: text, period: period.optional(), advisor: text.optional(),
  kind: z.enum(['project', 'thesis', 'manuscript']), description: text, authors: z.array(text).optional(),
  publications: z.array(id).default([]), review,
});
export const teachingSchema = z.strictObject({ id, institution: text, course: text, role: text.default('Teaching Assistant'), terms: z.array(text).min(1), review });
export const skillSchema = z.strictObject({ id, name: text, category: text, review });

export type Profile = z.infer<typeof profileSchema>;
export type Company = z.infer<typeof companySchema>;
export type Role = z.infer<typeof role>;
export type Contribution = z.infer<typeof contributionSchema>;
export type Project = z.infer<typeof projectSchema> & { caseStudy?: string };
export type Education = z.infer<typeof educationSchema>;
export type Coursework = z.infer<typeof courseworkSchema>;
export type Achievement = z.infer<typeof achievementSchema>;
export type Publication = z.infer<typeof publicationSchema>;
export type Research = z.infer<typeof researchSchema>;
export type Teaching = z.infer<typeof teachingSchema>;
export type Skill = z.infer<typeof skillSchema>;

export interface CareerData {
  profile: Profile;
  experience: Company[];
  projects: Project[];
  education: Education[];
  coursework: Coursework[];
  achievements: Achievement[];
  publications: Publication[];
  research: Research[];
  teaching: Teaching[];
  skills: Skill[];
}
