# Team Hub

Savvy Signature's Team Pulse: a TV dashboard combining a 2.5D virtual office with team availability, task progress, active projects and upcoming deadlines.

## Project status

Repository preparation only. No application, database, authentication or deployment has been implemented yet.

The supplied implementation blueprint is the starting reference. Its proposed stack is Next.js, React, TypeScript, Tailwind CSS, Prisma and PostgreSQL, with GSAP and either Rive or transparent video assets for animation. Versions and dependencies must be selected when implementation begins.

## Implementation order

1. Establish the source of users, tasks and projects, presence rules, dashboard calculations and TV access requirements.
2. Build the TV layout with clearly labelled demonstration data and static employee placeholders.
3. Connect the agreed data source and implement stale-data and connectivity states.
4. Add the office background, foreground cutouts and character animations.
5. Prepare kiosk deployment and device recovery for the selected TV hardware.

See [the scope notes](docs/implementation-scope.md) for the unresolved requirements.

## Git workflow

- Use the repository-local Rajan Puri Git identity linked to `rajan-puri`.
- Commit each substantial, coherent change with a descriptive message and push it to GitHub.
- Keep completed changes on `main`; merge any feature branches into `main` without discarding individual commits.
- Keep credentials, environment files, private team data and generated output out of Git.
- Run automated tests, lint, typechecks, builds or other testing workflows only when explicitly requested.
