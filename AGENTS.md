# Public Portfolio

## Purpose

This repository contains a personal engineering portfolio,
structured career information and a reusable résumé generator.

It is publicly accessible.

The repository must remain independently buildable and deployable.

## Technology preferences

- Astro
- TypeScript
- Tailwind CSS
- pnpm
- YAML
- Markdown
- Zod
- Playwright for PDF generation
- GitHub Actions
- GitHub Pages

Prefer static generation and minimal client-side JavaScript.

Avoid unnecessary frameworks, dependencies, runtime services
and infrastructure.

## Architecture

Maintain clear separation between:

- Structured content
- Data validation
- Content selection
- Website presentation
- Résumé composition
- PDF rendering

Keep shared career data loading and résumé rendering logic
independent of Astro.

The résumé generator must be reusable by external consumers
without running the website.

Do not require access to files outside this repository.

## Content management

Use YAML for structured information.

Use Markdown for long-form articles and project descriptions.

Maintain stable identifiers for career entities.

Avoid duplicated facts.

Use references to associate companies, roles, projects,
technologies and contributions.

Validate references before changing or removing identifiers.

Preserve known date precision and factual uncertainty.

Do not silently convert estimates into confirmed information.

## Writing guidelines

Write for recruiters, engineering managers and technical
interviewers.

Use clear, concise and professional language.

Prioritize:

- Personal contributions
- Technical complexity
- Engineering judgment
- Architectural decisions
- Leadership responsibilities
- Defensible outcomes

Avoid:

- Unsupported claims
- Marketing language
- Artificially inflated responsibilities
- Unexplained industry-specific terminology
- Excessive technology lists
- Fabricated metrics

Explain specialized engineering concepts so readers outside
the blockchain industry can understand their relevance.

## Confidentiality

Treat every tracked file, commit message and generated artifact
as publicly accessible.

Never include:

- Private contact information
- Company-specific job applications
- Confidential employer information
- Private repository references
- Proprietary implementation details
- Unapproved internal metrics
- Sensitive operational information
- Credentials or secrets

Draft flags and unpublished website routes do not make
committed content private.

Professional case studies should focus on approved public
information and general engineering principles.

Clearly label independent examples and hypothetical designs.

## Website design

Prioritize:

- Readability
- Accessibility
- Responsive layouts
- Clear information hierarchy
- Strong typography
- Minimal maintenance
- Fast loading
- Professional presentation

Avoid excessive visual effects and unnecessary interaction.

Use JavaScript only where it provides meaningful functionality.

## Résumé generation

Maintain framework-independent rendering logic.

Reuse validated career data.

Support declarative content selection and ordering.

Ensure generated résumés have:

- Selectable text
- Readable typography
- Consistent spacing
- Clear indentation
- Working hyperlinks
- Appropriate page breaks
- No content clipping or overlapping elements

Do not sacrifice readability to enforce an arbitrary page count.

## Development workflow

Use the existing package manager and lockfile.

Follow established repository conventions.

Avoid unrelated refactoring.

Keep changes focused and reviewable.

When implementation exists, run relevant:

- Content validation
- Type checking
- Tests
- Production builds
- Public résumé generation

Inspect rendered output when making visual changes.

Verify both desktop and mobile layouts when relevant.

## Deployment

Maintain compatibility with GitHub Pages.

Generate static artifacts only.

Ensure the deployment workflow can execute from a clean checkout.

Deploy only intended public artifacts.

No confidential information or external private repository
access should be necessary.

## Completion criteria

Before considering a task complete:

- Verify the requested functionality.
- Check that existing functionality remains intact.
- Confirm that content remains appropriate for publication.
- Report meaningful assumptions and limitations.
- Identify any verification that could not be performed.
