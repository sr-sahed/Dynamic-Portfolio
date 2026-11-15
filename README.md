# SR Portfolio OS — Headless Dynamic Portfolio Management Platform

A high-performance, database-driven portfolio management system and public delivery engine. Built with a modern **FastAPI** (Python 3.11+) asynchronous backend and a **React 19 + TypeScript + Vite + Tailwind CSS** frontend, SR Portfolio OS combines a private, 14-module Content Management Studio with an edge-ready, zero-join public portfolio delivery pipeline.

---

## Table of Contents

- [Architectural Overview](#architectural-overview)
- [Key Features](#key-features)
  - [Public Portfolio Experience](#public-portfolio-experience)
  - [Admin Management Studio](#admin-management-studio)
  - [Zero-Downtime Publishing Engine](#zero-downtime-publishing-engine)
- [Technology Stack](#technology-stack)
- [Project Directory Structure](#project-directory-structure)
- [Local Development Setup](#local-development-setup)
  - [Prerequisites](#prerequisites)
  - [1. Clone Repository](#1-clone-repository)
  - [2. Database Configuration](#2-database-configuration)
  - [3. Backend Setup](#3-backend-setup)
  - [4. Frontend Setup](#4-frontend-setup)
  - [5. Seed Administrator Account](#5-seed-administrator-account)
  - [6. Run Locally](#6-run-locally)
- [Environment Variables](#environment-variables)
- [Testing & Quality Assurance](#testing--quality-assurance)
- [Production Build & Deployment](#production-build--deployment)
  - [Frontend Production Build](#frontend-production-build)
  - [Backend Production Run](#backend-production-run)
  - [Nginx Reverse Proxy Configuration](#nginx-reverse-proxy-configuration)
- [Troubleshooting & FAQs](#troubleshooting--faqs)

---

## Architectural Overview

SR Portfolio OS is engineered with a strict separation between **Draft Management** and **Public Delivery**:

```
 ┌─────────────────────────────────────────────────────────────┐
 │                  SR Portfolio OS Studio                     │
 │          (Protected Admin at http://localhost:5173/admin)    │
 └──────────────────────────────┬──────────────────────────────┘
                                │
                                ▼
                   Active PostgreSQL Database
             (Draft tables: projects, skills, profile...)
                                │
                                ▼
         ┌─────────────────────────────────────────────┐
         │       Atomic Publishing Snapshot Engine     │
         │  (Compiles draft DB state into immutable    │
         │   JSON payload stored in published_versions)│
         └──────────────────────┬──────────────────────┘
                                │
                                ▼
 ┌─────────────────────────────────────────────────────────────┐
 │                Zero-Join Public Delivery                    │
 │               (GET /api/v1/public/portfolio/{slug})         │
 │          HTTP 304 ETag caching, sub-millisecond response    │
 └─────────────────────────────────────────────────────────────┘
```

1. **Transactional Draft State**: All edits in the admin studio (reordering skills, updating bios, uploading project covers) mutate relational database tables and increment the portfolio `draft_version`.
2. **Private Live Preview**: Admins can inspect changes in real time via `/preview` without affecting the live public portfolio.
3. **Immutable Publishing**: Clicking **Publish** packages all visible content into a standalone JSON snapshot.
4. **Instant Rollback & Prune**: Revert to any past release with one click, or prune historical snapshots to keep database storage compact.
5. **Zero-Join Edge Delivery**: Visitors querying `/` or `/p/:slug` receive the pre-compiled snapshot with ETag HTTP caching (`304 Not Modified`), eliminating multi-table joins on high-traffic public views.

---

## Key Features

### Public Portfolio Experience
- **Hero & Identity**: Customizable hero badge, dynamic headline, sub-headline, and an interactive **Job Availability** badge (`Available for Hire` / `Not Available`) positioned directly on the profile avatar with pulsating indicator.
- **Core Identity Tags**: Highlights core engineering disciplines (e.g., *Distributed Systems*, *Cloud Native*, *AI Pipelines*).
- **Social Connect**: Dynamic social links (GitHub, LinkedIn, YouTube, Facebook, X, etc.) with custom labels and platform icon rendering.
- **12 Dynamic Content Sections**:
  - **About & Philosophy**: Rich Markdown biography and academic narrative.
  - **Services & Offerings**: Consulting services with feature checklists, pricing indicators, and technology badges.
  - **Startup Showcase**: Spotlight ventures with pitch decks, stage, traction metrics, and live product demos.
  - **Blog & Technical Writing**: Markdown articles with cover images, reading times, and topic tags.
  - **Featured Projects**: Project cards with live demo links, GitHub repo links, and tech stacks.
  - **Skills & Stack**: Interactive proficiency bars, categorized technology stacks, and optional skill notes.
  - **Work Experience**: Timeline with auto-calculated duration (e.g. *1 yr 7 mos*), roles, and accomplishments.
  - **Education & Degrees**: Degree tracking with optional start date, graduation year, GPA, and "Currently Studying" badge.
  - **Publications & Research**: Academic papers, citation counts, DOI links, and abstract previews.
  - **Certifications & Honors**: Certificate credentials featuring achievement year (expiry dates omitted).
  - **Contact & Inquiries**: "Get in Touch" form sending inquiries directly into the Studio Inbox.
- **Adaptive Theming**: Real-time CSS variable rendering based on the active theme's tokens (colors, font families, radius, glassmorphism).

### Admin Management Studio
- **16 Specialized Management Tabs**:
  1. `UsersTab` (*SuperAdmin Only*): Provision new tenant accounts with auto-slug generation, search users, toggle active/suspended states, reset tenant credentials, and manage tenant offboarding.
  2. `ProfileTab`: Full name, headlines, bio markdown, contact info, job status toggle, avatar, and resume CV uploads.
  3. `ServicesTab`: Manage freelance/consulting services, features, and pricing hints.
  4. `StartupTab`: Showcase startups and ventures with metrics and URLs.
  5. `BlogTab`: Create, edit, and publish technical markdown blog posts.
  6. `ProjectsTab`: Project portfolio entries with media asset linking and live URLs.
  7. `SkillsTab`: Technical competencies with proficiency sliders and optional notes.
  8. `ExperienceTab`: Career timeline with role, employer, and tenure details.
  9. `EducationTab`: Academic records with optional start years and GPA tracking.
  10. `PublicationsTab`: Research papers and citations with DOI support.
  11. `CertificationsTab`: Professional certificates and licenses with achievement years.
  12. `MessagesTab`: Studio inbox for public inquiries with read/unread markers and sender audit details.
  13. `SectionsTab`: Toggle visibility, rename titles/subtitles, and reorder homepage sections.
  14. `ThemesTab`: Custom color palettes, typography, and border radiuses.
  15. `PublishTab`: Review draft changes, compare revisions, publish live releases, roll back, or prune historical storage.
  16. `SecurityTab`: Self-service password management, cryptographic token version display, and account session security.
- **Reliable Delete Confirmation Modal**: Custom DOM-based `DeleteConfirmModal` implemented across all content tabs, eliminating timing and dismissal issues common with native browser popups.

### Multi-User SaaS Architecture & Tenant Isolation
- **Role-Based Access Control (RBAC)**:
  - **SuperAdmin**: Full administrative authority, user provisioning, portfolio suspension, credential overrides, and platform metrics.
  - **Portfolio Owner**: Isolated personal workspace with zero cross-tenant access to other users' draft content, inbox messages, or published releases.
  - **Editor**: Granular content editing privileges.
- **Automated Tenant Provisioning**: Automatically generates collision-free slugs, initializes personal profile schemas, provisions 12 default sections, and configures base dark themes upon user creation.
- **Instant Session Invalidation**: Stateful `token_version` tracking in signed JWTs enables instant single-user or global session revocation upon password updates, admin resets, or account deactivations without requiring external cache dependencies.
- **Multi-Tenant Public Routing**:
  - `/` -> Default platform showcase portfolio
  - `/p/:slug` -> Individual tenant live portfolio delivery with automated 403 suspension guards
  - `/admin/login` -> Universal authentication portal with automated tenant routing

### Zero-Downtime Publishing Engine
- **Draft Comparison**: View the current draft version vs. active live release version.
- **Changelog Tracking**: Record changelog notes for every published version.
- **Instant Rollback**: Restore any previously published snapshot instantly.
- **Storage Pruning**: One-click pruning endpoint (`POST /api/v1/admin/publishing/prune`) removes obsolete snapshots while preserving the active release and rollback buffer.

---

## Technology Stack

| Domain | Technology | Purpose |
|---|---|---|
| **Backend Framework** | [FastAPI](https://fastapi.tiangolo.com/) `0.115+` | Asynchronous high-performance REST API |
| **Language Runtime** | [Python](https://www.python.org/) `3.11+` | Backend application runtime |
| **Database ORM** | [SQLAlchemy](https://www.sqlalchemy.org/) `2.0+` | Async ORM and query builder |
| **Async DB Driver** | [asyncpg](https://github.com/MagicStack/asyncpg) `0.29+` | Async PostgreSQL driver |
| **Migrations** | [Alembic](https://alembic.sqlalchemy.org/) `1.13+` | Database schema migrations |
| **Password Hashing** | [Argon2id](https://pypi.org/project/argon2-cffi/) `23.1+` | Production-grade memory-hard password hashing |
| **Authentication** | [PyJWT](https://pyjwt.readthedocs.io/) `2.9+` | Cryptographically signed HttpOnly JWT session cookies |
| **Object Storage** | [Boto3](https://boto3.amazonaws.com/v1/documentation/api/latest/index.html) | Local disk uploads or AWS S3 / Cloudflare R2 |
| **Rate Limiting** | [SlowAPI](https://slowapi.readthedocs.io/) | Brute-force and DDoS protection |
| **Frontend Framework**| [React](https://react.dev/) `19.2+` | Declarative UI layer |
| **Build Tooling** | [Vite](https://vite.dev/) `8.3+` | Next-generation frontend tooling and HMR |
| **Language** | [TypeScript](https://www.typescriptlang.org/) `~6.0` | Strict static type safety |
| **Styling** | [Tailwind CSS](https://tailwindcss.com/) `v4` | Utility-first responsive CSS styling |
| **Icons** | [Lucide React](https://lucide.dev/) | Clean, consistent UI iconography |
| **Markdown** | [React Markdown](https://github.com/remarkjs/react-markdown) + [Remark GFM](https://github.com/remarkjs/remark-gfm) | GitHub-flavored markdown parsing |

---

## Project Directory Structure

```
Dynamic-Portfolio/
├── README.md                      # Primary project documentation
├── PRODUCTION_ROADMAP.md          # Multi-user SaaS production upgrade roadmap
├── backend/                       # FastAPI Application
│   ├── pyproject.toml             # Python dependencies and tool configs
│   ├── alembic.ini                # Alembic database migration configuration
│   ├── .env.example               # Backend environment variable template
│   ├── alembic/                   # Database migration versions
│   │   └── versions/              # Migration scripts (schema definitions)
│   ├── app/
│   │   ├── main.py                # Application factory, CORS, exception handling
│   │   ├── core/                  # Core configurations, database, security
│   │   │   ├── config.py          # Pydantic Settings management
│   │   │   ├── database.py        # Async engine & session lifecycle
│   │   │   └── security.py        # Argon2id hashing & JWT token handling
│   │   ├── models/                # SQLAlchemy database entities
│   │   │   ├── auth.py            # User model (superusers & owners)
│   │   │   ├── portfolio.py       # Portfolio root entity
│   │   │   ├── profile.py         # Profile, bio & job availability
│   │   │   ├── content.py         # Projects, skills, experience, education, etc.
│   │   │   ├── publishing.py      # Immutable snapshot versions
│   │   │   ├── contact.py         # Studio inbox messages
│   │   │   ├── media.py           # Uploaded media assets
│   │   │   └── sections.py        # Section registry & ordering
│   │   ├── schemas/               # Pydantic validation models
│   │   ├── api/                   # REST routing
│   │   │   ├── deps.py            # Authentication & PortfolioContext dependencies
│   │   │   └── v1/                # Version 1 API routers
│   │   │       ├── auth.py        # /login, /logout, /me
│   │   │       ├── public.py      # /public/portfolio/{slug}, /public/contact/{slug}
│   │   │       ├── health.py      # Health probes
│   │   │       └── admin/         # 15 Admin CRUD routers (profile, projects, etc.)
│   │   ├── services/              # Business logic (snapshot compiler, media storage)
│   │   └── cli/                   # Administrative CLI commands (seed_admin.py)
│   ├── tests/                     # Pytest automated test suites (22 tests)
│   └── uploads/                   # Local file storage directory
└── frontend/                      # React 19 + TypeScript + Vite Application
    ├── package.json               # Node.js dependencies and scripts
    ├── vite.config.ts             # Vite proxy and Tailwind CSS plugin setup
    ├── index.html                 # Single page application entry point
    └── src/
        ├── main.tsx               # React application mounting
        ├── App.tsx                # Client-side routing configuration
        ├── index.css              # Global styles & Tailwind theme directives
        ├── context/
        │   └── AuthContext.tsx    # Owner authentication state & session refresh
        ├── components/
        │   ├── ProtectedRoute.tsx # Route guard for /admin and /preview
        │   ├── admin/
        │   │   └── DeleteConfirmModal.tsx # Reusable non-blocking confirmation modal
        │   └── portfolio/
        │       └── PortfolioView.tsx      # Public portfolio rendering engine
        └── pages/
            ├── public/            # Public live portfolio page
            ├── preview/           # Private draft preview mode
            └── admin/             # Studio dashboard & 14 management tabs
```

---

## Local Development Setup

### Prerequisites
- **Python**: Version `3.11` or higher
- **Node.js**: Version `18.0` or higher (LTS recommended) and `npm`
- **PostgreSQL**: Version `14.0` or higher running locally or in Docker

---

### 1. Clone Repository

```bash
git clone https://github.com/your-username/Dynamic-Portfolio.git
cd Dynamic-Portfolio
```

---

### 2. Database Configuration

Start your local PostgreSQL service and create a dedicated database:

```bash
# Using PostgreSQL CLI
psql -U postgres
CREATE DATABASE portfolio_os;
\q
```

---

### 3. Backend Setup

Open a terminal and navigate to `backend/`:

```bash
cd backend

# Create and activate Python virtual environment
python3 -m venv .venv
source .venv/bin/activate    # On Windows: .venv\Scripts\activate

# Install dependencies in editable mode with dev dependencies
pip install -e ".[dev]"

# Create your local .env file
cp .env.example .env
```

Edit `backend/.env` with your preferred credentials and database URL:

```ini
ENVIRONMENT=development
DEBUG=True
SECRET_KEY=generate-a-secure-random-key-at-least-32-characters-long
DATABASE_URL=postgresql+asyncpg://postgres:yourpassword@localhost:5432/portfolio_os
SYNC_DATABASE_URL=postgresql+psycopg://postgres:yourpassword@localhost:5432/portfolio_os
SESSION_COOKIE_NAME=sr_portfolio_session
SESSION_EXPIRE_SECONDS=604800
COOKIE_SECURE=False
COOKIE_SAMESITE=lax
CORS_ORIGINS=["http://localhost:5173","http://127.0.0.1:5173"]

MEDIA_STORAGE_BACKEND=local
MEDIA_LOCAL_DIR=./uploads
```

Run Alembic database migrations:

```bash
alembic upgrade head
```

---

### 4. Frontend Setup

Open a new terminal and navigate to `frontend/`:

```bash
cd frontend

# Install Node dependencies
npm install
```

---

### 5. Seed Administrator Account

Initialize your administrator user, default portfolio, theme, and default sections:

```bash
cd backend
source .venv/bin/activate

python -m app.cli.seed_admin \
  --email admin@sahed.dev \
  --password "AdminSecret2026!" \
  --name "S. R. Sahed"
```

Output:
```
🚀 Seeding SR Portfolio OS owner account: admin@sahed.dev...
✨ Creating owner user: S. R. Sahed (admin@sahed.dev)
✨ Creating default portfolio: sahed
✨ Initializing default Profile & Biography
🌱 Initialized 12 default portfolio sections
🎨 Initialized default theme: Cyber Deep Blue
🎉 Database seeded successfully!
```

---

### 6. Run Locally

#### Start Backend Dev Server
```bash
cd backend
source .venv/bin/activate
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```
Backend Swagger Documentation will be available at: `http://localhost:8000/docs`

#### Start Frontend Dev Server
```bash
cd frontend
npm run dev
```
Frontend application will be available at: `http://localhost:5173`

#### Application Access URLs
- **Public Live Portfolio**: `http://localhost:5173` or `http://localhost:5173/p/sahed`
- **Owner Studio Sign-in**: `http://localhost:5173/admin/login`
- **Owner Studio Dashboard**: `http://localhost:5173/admin`
- **Private Draft Preview**: `http://localhost:5173/preview`

Default Credentials (from seed):
- **Email**: `admin@sahed.dev`
- **Password**: `AdminSecret2026!`

---

## Environment Variables

| Variable | Description | Default / Example |
|---|---|---|
| `ENVIRONMENT` | Runtime environment (`development`, `staging`, `production`) | `development` |
| `DEBUG` | Enable debug logs and FastAPI interactive API docs (`/docs`) | `True` |
| `SECRET_KEY` | Cryptographic secret for signing JWT session cookies (min 32 chars) | `your-secret-key-32-chars` |
| `DATABASE_URL` | Async PostgreSQL connection string using `asyncpg` | `postgresql+asyncpg://user:pass@localhost:5432/portfolio_os` |
| `SYNC_DATABASE_URL` | Sync PostgreSQL connection string using `psycopg` (for migrations) | `postgresql+psycopg://user:pass@localhost:5432/portfolio_os` |
| `SESSION_COOKIE_NAME` | Name of the HttpOnly session cookie | `sr_portfolio_session` |
| `SESSION_EXPIRE_SECONDS` | Cookie expiration in seconds (default: 7 days) | `604800` |
| `COOKIE_SECURE` | Set to `True` in production (enforces HTTPS only) | `False` (dev) / `True` (prod) |
| `COOKIE_SAMESITE` | SameSite cookie policy (`lax`, `strict`, `none`) | `lax` |
| `CORS_ORIGINS` | JSON array of permitted frontend origins | `["http://localhost:5173"]` |
| `MEDIA_STORAGE_BACKEND` | Storage provider (`local`, `s3`, `r2`) | `local` |
| `MEDIA_LOCAL_DIR` | Directory path for local uploads | `./uploads` |
| `S3_BUCKET_NAME` | S3 or Cloudflare R2 bucket name | `sr-portfolio-media` |
| `S3_ENDPOINT_URL` | S3 compatible custom endpoint (e.g., Cloudflare R2 endpoint) | `https://<account-id>.r2.cloudflarestorage.com` |
| `S3_ACCESS_KEY_ID` | Object storage access key ID | `AKIA...` |
| `S3_SECRET_ACCESS_KEY` | Object storage secret key | `...` |
| `S3_PUBLIC_DOMAIN` | Public CDN domain for media assets | `https://cdn.sahed.dev` |

---

## Testing & Quality Assurance

### Run Backend Pytest Suite
The backend contains 24 automated test suites covering authentication, multi-tenant user provisioning, tenant data isolation, content CRUD, media handling, presentation, zero-join publishing, and security:

```bash
cd backend
source .venv/bin/activate
pytest tests/
```

Expected output:
```
tests/test_auth.py ........                                              [ 33%]
tests/test_content_crud.py ....                                          [ 50%]
tests/test_health.py ..                                                  [ 58%]
tests/test_media.py .                                                    [ 62%]
tests/test_multi_tenant.py ..                                            [ 70%]
tests/test_presentation.py ...                                           [ 83%]
tests/test_publishing.py ..                                              [ 91%]
tests/test_security.py ..                                                [100%]
============================== 24 passed in 2.89s ==============================
```

### Typecheck & Lint Frontend
```bash
cd frontend
npm run build    # Runs TypeScript compiler (tsc -b) and Vite production bundle
npm run lint     # Runs Oxlint code inspections
```

---

## Production Build & Deployment

### Frontend Production Build

Compile the React frontend into static assets:

```bash
cd frontend
npm run build
```

This creates an optimized, minified bundle in `frontend/dist/`.

---

### Backend Production Run

In production, run Uvicorn behind a process manager such as **Systemd** or **Supervisor**:

```bash
cd backend
source .venv/bin/activate

# Execute migrations on deployment
alembic upgrade head

# Run Uvicorn with multiple workers
gunicorn -w 4 -k uvicorn.workers.UvicornWorker app.main:app --bind 127.0.0.1:8000
```

---

### Nginx Reverse Proxy Configuration

Configure Nginx to serve the frontend static files and proxy API and media requests to Uvicorn:

```nginx
server {
    listen 80;
    server_name sahed.dev www.sahed.dev;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name sahed.dev www.sahed.dev;

    ssl_certificate /etc/letsencrypt/live/sahed.dev/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/sahed.dev/privkey.pem;

    # Frontend Single Page Application
    root /var/www/sr-portfolio-os/frontend/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    # Backend API Endpoints
    location /api/ {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # Uploads (if using local storage backend)
    location /uploads/ {
        alias /var/www/sr-portfolio-os/backend/uploads/;
        expires 30d;
        add_header Cache-Control "public, no-transform";
    }
}
```

*Note: In production `.env`, ensure `COOKIE_SECURE=True` so session tokens are only transmitted over HTTPS.*

---

## Troubleshooting & FAQs

### 1. `sqlalchemy.exc.OperationalError: Connection refused`
- **Cause**: PostgreSQL is not running or `DATABASE_URL` port/credentials in `.env` are mismatched.
- **Fix**: Check `pg_isready` and confirm PostgreSQL is running on port 5432. Verify username and password in `backend/.env`.

### 2. `alembic: command not found`
- **Cause**: Virtual environment is not activated.
- **Fix**: Run `source .venv/bin/activate` in `backend/` before executing Alembic commands.

### 3. Public Portfolio shows "Portfolio Not Yet Published"
- **Cause**: The portfolio has draft content in the database but no active snapshot published yet.
- **Fix**: Log in to `http://localhost:5173/admin/login`, open the **Publish & Rollback** tab (or click **Publish Now** in the top bar), and create the initial release snapshot.

### 4. Session Cookie Not Persisting Across Requests
- **Cause**: If testing over plain HTTP while `COOKIE_SECURE=True`, browsers will reject the cookie.
- **Fix**: For local development (`http://localhost:5173`), set `COOKIE_SECURE=False` in `backend/.env`. Set it to `True` only when serving over HTTPS.

### 5. Media Upload Fails with 400 or 500
- **Cause**: Local upload directory does not exist or lacks write permissions.
- **Fix**: Ensure `backend/uploads/` exists with proper write permissions (`chmod 755 backend/uploads`), or verify S3 credentials if using cloud object storage.
