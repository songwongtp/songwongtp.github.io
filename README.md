# Engineering Portfolio

A static engineering portfolio, structured career data and reusable
résumé generator.

This repository is public and builds independently. Include approved public
career information and intended public assets in its Git history.

## Development

Requires Node.js 22 and pnpm. The current locked dependencies recommend
Node.js 22.19 or newer.

```sh
pnpm install --frozen-lockfile
pnpm exec playwright install chromium
pnpm dev
```

```sh
pnpm validate
pnpm check
pnpm test
pnpm build
pnpm verify:site
```

The Astro site is generated into `dist/`. Public résumé downloads are
disabled. Keep generated PDFs outside this repository and its Pages output.
The reusable renderer accepts local configuration through `CAREER_RESUMES_DIR`.

## Content

The career data loader validates structured YAML in `content/`.

- `profile.yaml` holds the profile, approved public links, optional canonical
  `website` shown on résumés, and the `resumeDownload` flag.
- `experience/<company-id>.yaml` defines companies, relationships and roles.
- `projects/<project-id>/metadata.yaml` defines projects and individual
  contributions, with role and technology references. An optional
  `case-study.md` contains long-form engineering writing. Screenshot files
  live in the project's `assets/` directory and have captions, attribution
  and review status in `metadata.yaml`. Use level-two Markdown headings for
  story sections. Set a screenshot's optional `section` to the heading ID
  to place it alongside that part of the story. The first unassigned image
  serves as the cover.
  Set `portfolioVisible: false` to retain a project in the career dataset
  without generating a portfolio card, page or project assets. An independent
  project can use an empty `roles` list on its contributions.
- `education.yaml`, `publications.yaml`, `achievements.yaml` and
  `skills.yaml` contain reusable facts.
- `coursework.yaml` optionally records courses by institution or training
  program. The portfolio displays coursework under Education. Résumé variants
  currently focus on degree credentials and selected experience.
- Dates support year, month or day precision. Mark approximate date ranges
  explicitly.
- Project cards are grouped by the earliest associated career and sorted by
  the optional `latestContribution` date, newest first. Include the date of
  the latest observed authored work when it is known. Projects shared across
  companies retain their later affiliations. Set `portfolioArea` to `backend`
  or `frontend` to group projects in the corresponding project tab.
- For a card in the homepage Selected tab, add an optional `feature` object
  to a visible project's metadata with `order` (a unique nonnegative integer),
  `title`, and `summary`. Use `outcomeContribution` to reference an existing
  contribution's approved `outcome`. Selected cards use one continuous grid
  in feature order, while area tabs remain grouped by career origin. Project
  links carry their originating collection so Projects and neighboring links
  return to the relevant collection. Existing project URLs remain valid.
  A role's optional `summary` provides its curated website description, while
  responsibilities remain available to résumé variants and applications.
- Achievements support a concise résumé `detail`, an optional longer website
  `description`, and a public `reference` link.
- Choose `review: reviewed` only once the record is accurate and suitable
  for publication. Validation rejects unreviewed records by default.

The role references in a contribution are ordered with the principal role
first. A résumé configuration in `resumes/<variant>.yaml` selects companies,
roles, contributions, responsibilities and skills using IDs. Public variant
files hold generic selections. Keep résumé wording overrides keyed by selected
contribution IDs in the private caller's configurations.
Set `projectsFirst: true` on a company selection to lead with project work.
Use `preferPageBreakBefore: true` on a company selection to prefer a page break
before it when both pages fit at the usual margins.
Set `academicSectionsAfterExperience: true` to place technical skills, honors
and academic sections after experience. Set `publications: summary` for a
compact co-authorship and research summary linked to the portfolio.

Experience summaries keep the main role responsibilities visible and make named project
contributions expandable within each role. Linked project
pages present the case study when one exists, with project-level website and
repository links. Résumés group selected contribution bullets by project
and keep role-level responsibilities separate.

`CAREER_PREVIEW=1` opts into explicitly marked local review rendering.
`CAREER_DATA_DIR` and `CAREER_RESUMES_DIR` may be set for a local preview.
Normal builds use the repository's own content and reject unresolved facts.
Do not publish review previews.

## Shared renderer

The data loader, résumé selection, HTML composer and PDF renderer are
framework-independent TypeScript. Consumers can prepare a draft with
`pnpm application:prepare <output-directory> [variant]` and render a
reviewed configuration with
`pnpm application:render <config> <contact> <pdf> <manifest>`.

The caller supplies reviewed contact information. The renderer never
requires access to a separate repository.

GitHub Actions validates, tests and deploys the static build through GitHub
Pages. The workflow checks that the output contains no PDFs before uploading it.
