# Engineering Portfolio

A static engineering portfolio with structured career data.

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

The Astro site is generated into `dist/`. Keep generated documents outside
this repository and its Pages output.

## Content

The career data loader validates structured YAML in `content/`.

- `profile.yaml` holds the profile, approved public links, optional canonical
  `website`, and the profile introduction.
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
  program. The portfolio displays coursework under Education.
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
  responsibilities remain available in the structured content.
- Achievements support a concise `detail`, an optional longer website
  `description`, and a public `reference` link.
- Choose `review: reviewed` only once the record is accurate and suitable
  for publication. Validation rejects unreviewed records by default.

The role references in a contribution are ordered with the principal role
first. Keep IDs stable when editing published data.

Experience summaries keep the main role responsibilities visible and make named project
contributions expandable within each role. Linked project
pages present the case study when one exists, with project-level website and
repository links.

`CAREER_PREVIEW=1` opts into explicitly marked local review rendering.
`CAREER_DATA_DIR` and `CAREER_PREVIEW_OUT_DIR` may be set for a local preview.
Normal builds use the repository's own content and reject unresolved facts.
Do not publish review previews.

## Organization marks

Primary experience and education headings use the site-only organization
mapping in `src/site/organizations.ts`.

- Initia Labs — [DoraHacks-hosted PNG](https://cdn.dorahacks.io/static/files/19c0d12f43529186fa709d646cd979d9.png).
- Terraform Labs — [Medium-hosted PNG](https://miro.medium.com/v2/resize:fit:720/1%2AOj_Yn3tnJGEHcD2YpyxoWQ.png).
- Alles Labs — `alles_logo_color.svg` from the official
  [media kit, Logos → Alles Labs → Icon Only](https://alleslabs.notion.site/Alles-Labs-Brand-Assets-5815155b1eb04dfb8c4a4d8fb2145888?pvs=4).
- Band Protocol — standalone `band-logomark.svg` from the official
  [Brand Assets & Guidelines](https://www.bandprotocol.com/brand-assets),
  with half-mark clearance and the original color.
- PageBites, Inc. — imo app icon from the official
  [Google Play listing](https://play.google.com/store/apps/details?id=com.imo.android.imoim),
  with the white background and padding removed.
- UW–Madison — generic filled graduation-cap icon in
  [Badger Red](https://brand.wisc.edu/visual-identity/colors/). External use of the
  official crest requires approval under the [logo usage guidelines](https://brand.wisc.edu/visual-identity/logos/usage/).

The organization marks identify the respective employers in their experience
entries. Their proportions and colors are preserved. Employer marks use a
common alignment and spacing, with the Band mark inset for its clearance.

## Deployment

GitHub Actions validates, tests and deploys the static build through GitHub
Pages. The workflow checks that the output contains no PDFs before uploading it.
