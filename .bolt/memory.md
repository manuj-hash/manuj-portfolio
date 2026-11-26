# Project memory

## Product intent & audience

- Personal portfolio website showcasing work, skills, and contact info to visitors/recruiters/clients.
- Hero section now built as the first major section.

## Brand personality & voice

- Aiming for beautiful, non-cookie-cutter, production-worthy (per `.bolt/prompt`).
- Visual tone leans editorial/monochrome: grayscale portrait treatment in hero.
- Specific name, title, and bio still pending from user.

## Visual design & UX direction

- Framework: Vite + React + Tailwind CSS, Lucide React icons; `@/` path alias (`@/` → `src/`).
- Hero uses a circular grayscale profile photo as the central visual anchor.
- Portrait asset is uploaded by user and referenced directly (replaced placeholder).
- Production build verified passing after hero changes.

## Decisions, constraints & rationale

- Stack fixed by template: Vite + React + Tailwind + Lucide React.
- No extra UI/icon theme packages unless explicitly requested.
- Hero portrait: grayscale + circular chosen to align with existing layout and aesthetic direction.
- No external packages added for hero implementation.

## Open questions & assumptions

- Missing: user name/title, bio, projects, skills/services, experience, contact info, full style preferences.
- Assumption: single-page or multi-section scrolling layout; hero is section one.
- Assumption: responsive desktop + mobile expected.
- Unresolved: whether grayscale treatment extends beyond hero to other sections.