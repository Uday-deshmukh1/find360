# Find360
### From community research in Amravati to a property-discovery prototype

**Led by Uday Deshmukh · 10-member team · 100+ field surveys · Amravati, Maharashtra**

Find360 is a group project built around a real-world problem identified through field research in Amravati. Our team conducted **more than 100 surveys**, used that research to identify a local need, and developed a working prototype focused on helping people discover rental and sale properties and connect with owners.

The project brings together community engagement, team leadership, product thinking, and practical web development.

## Survey and team documentation

These photographs document the team's field-research and project activities. The images are stored in this repository and display directly on GitHub.

### Field-research visit

<img src="docs/images/survey/survey-03.jpg" alt="Photograph provided by the team from its field-research activities in Amravati" width="850">

*Documentation from the team's survey and field-research activities.*

### Project team

<img src="docs/images/survey/survey-02.jpg" alt="Find360 team members together during project activities" width="850">

*Team members who contributed to the group project.*

### Team activity

<img src="docs/images/survey/survey-01.jpg" alt="Find360 team members during a project activity" width="850">

*An additional photograph from the team's project journey.*

[Explore the prototype](https://find360site.xyz) · [Technical setup](docs/SETUP.md) · [Validation report](docs/VERIFICATION.md) · [Build & deployment](https://github.com/Uday-deshmukh1/find360/actions/workflows/pages.yml)

---

## Project at a glance

| | Details |
| --- | --- |
| **Project lead** | [Uday Deshmukh](https://github.com/Uday-deshmukh1) |
| **Team** | 10 members |
| **Research** | 100+ field surveys conducted by the team |
| **Community focus** | Amravati, Maharashtra |
| **Problem area** | Local property discovery and access to useful listing information |
| **Delivered outcome** | A web prototype with property browsing, owner listings, authentication, favorites, and administrative review |
| **Architecture** | Static web frontend + Supabase backend |
| **Stage** | Research-led prototype; not a production-scale service |

## The problem we chose to address

Finding a suitable property involves more than seeing an advertisement. People need a practical way to compare location, price, property details, and contact information before deciding which options to pursue.

Our field research in Amravati informed the choice to work on this local property-discovery problem. Find360 turns that problem into a focused prototype: a shared place to browse properties, publish listings, and manage them through a review workflow.

The **100+ surveys describe the team's research effort**. They are not a claim of 100+ platform users, completed transactions, or measured business impact.

## From fieldwork to prototype

1. **Engage with the community** — conduct field surveys in Amravati to understand local needs.
2. **Identify a real-world problem** — use the research to select a problem the team could address through software.
3. **Define a practical solution** — focus the prototype on property discovery, listing information, and owner contact.
4. **Build as a team** — develop the user-facing website and its supporting data, authentication, and management flows.
5. **Verify and deliver** — organize the codebase, add automated checks, and deploy the frontend through GitHub Pages.

## Leadership and collaboration

**Uday Deshmukh led the 10-member group through the project's research and prototype-development journey.** The fieldwork and final prototype are shared team contributions.

This project demonstrates:

- **Team leadership:** leading a group toward a common, concrete project outcome.
- **Community engagement:** grounding the project in field research with people in Amravati.
- **Problem-solving:** translating an identified local need into a software prototype.
- **Collaboration:** combining the team's research and development efforts.
- **Technical delivery:** connecting frontend interfaces, backend services, automated checks, and deployment.

> **Interview summary:** “I led a 10-member team on Find360, a community-focused project in Amravati. We conducted more than 100 field surveys, identified a local problem, and developed a property-discovery prototype. The experience connected team leadership and field research with the practical work of delivering a web application.”

## What the prototype includes

| Area | Implemented capabilities |
| --- | --- |
| **Property discovery** | Rental and sale listings; search by title or location; maximum-price filtering |
| **Property details** | Photos, pricing, descriptions, amenities, and owner contact information |
| **Accounts** | Email/password authentication and Google sign-in integration through Supabase |
| **Favorites** | Save and remove properties from an account's favorites |
| **Owner workflow** | Submit listings with photos and manage owned listings |
| **Administrative review** | Approve or reject listings, manage verification badges, roles, and account bans |
| **Delivery** | Automated validation, browser regression tests, and GitHub Pages deployment |

These are prototype capabilities. Their live operation depends on a correctly configured and reachable Supabase project.

## Technology and architecture

| Layer | Technology |
| --- | --- |
| Frontend | HTML, CSS, JavaScript; Tailwind CSS on selected pages |
| Backend services | Supabase PostgreSQL, Auth, and Storage |
| Data access | Supabase browser client and PostgreSQL Row Level Security policies |
| Maps | Leaflet and OpenStreetMap |
| Development tooling | Node.js static server and build/validation scripts |
| Testing | Node.js test runner, Playwright, and PGlite |
| Hosting & CI/CD | GitHub Pages and GitHub Actions |

The browser connects directly to Supabase. There is no separate custom Node.js API server; `backend/` contains the database schema and seed scripts.

## Quality checks and current status

The repository includes **14 automated tests: 4 server/database tests and 10 browser regression tests**. The reorganization was verified locally and through GitHub Actions, including JavaScript syntax, asset references, database setup, browser flows, and the production build.

Browser tests use controlled backend responses. They validate application behavior without creating accounts or modifying production data.

**Known live-service issue — last checked December 7, 2026:** the configured Supabase hostname did not resolve. The frontend was deployed successfully, but live authentication, uploads, and database operations require the Supabase project to be restored or its public connection settings to be updated. See the [verification report](docs/VERIFICATION.md) for the tested scope and limitations.

## Repository structure

```text
find360/
├── frontend/                  # Public website
│   ├── assets/
│   │   ├── css/                # Shared and page-specific styles
│   │   ├── js/                 # Page logic, helpers, public configuration
│   │   ├── images/             # Branding assets
│   │   └── vendor/             # Supabase browser client
│   ├── pic/                    # Property photos; existing URLs preserved
│   └── *.html                 # Landing, login, listings and dashboard pages
├── backend/
│   └── supabase/              # Database schema, policies and demo seed data
├── docs/
│   ├── images/survey/         # The three photographs shown above
│   └── archive/               # Historical project report
├── scripts/                   # Local server, build and validation tools
├── tests/                     # Server, database and browser tests
├── .github/workflows/         # CI and GitHub Pages deployment
├── local/                     # Private originals and backups; Git-ignored
└── README.md
```

## Run locally

Use **Node.js 22 or newer**.

```sh
git clone https://github.com/Uday-deshmukh1/find360.git
cd find360
npm ci
npm start
```

Open **http://127.0.0.1:3000**.

Configure the backend using the [setup guide](docs/SETUP.md). Only a Supabase **publishable key** belongs in `frontend/assets/js/supabase-config.js`; never put secret or service-role keys in frontend code.

### Validate the project

```sh
npm run check
npm test
npx playwright install chromium
npm run test:browser
npm run build
npm run check:live
```

`npm run check:live` separately checks the configured Supabase service and will fail while the known connectivity issue remains unresolved.

### Deployment

A push to `main` runs the [GitHub Actions workflow](.github/workflows/pages.yml), validates the project, and publishes the frontend build to GitHub Pages. Private local files, database backups, and survey originals are excluded from the deployed site.

## Further documentation

- [Setup and manual acceptance checks](docs/SETUP.md)
- [Backend and database notes](backend/README.md)
- [Verification results and limitations](docs/VERIFICATION.md)
- [Design notes](docs/DESIGN.md)
- [Archived project report](docs/archive/PROJECT_REPORT.md) — historical context; describes an earlier architecture

---

**Project led by Uday Deshmukh, with research and development contributions from the Find360 team.**
