<p align="center">
  <strong><a href="README.md">العربية (الرئيسية)</a></strong> | <strong>English</strong>
</p>

<h1 align="center">QuizForge — Online Quiz &amp; Assessment Platform</h1>

<p align="center">
  A modern full-stack SaaS platform for creating, managing, publishing, and sharing interactive online quizzes with a distraction-free participant experience, server-side auto-grading, countdown timers, detailed analytics, full Arabic/English bilingual support, and Light/Dark mode.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-16-000000?style=for-the-badge&logo=nextdotjs&logoColor=white" alt="Next.js" />
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React" />
  <img src="https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/PostgreSQL-16-4169E1?style=for-the-badge&logo=postgresql&logoColor=white" alt="PostgreSQL" />
  <img src="https://img.shields.io/badge/Prisma-6-2D3748?style=for-the-badge&logo=prisma&logoColor=white" alt="Prisma" />
  <img src="https://img.shields.io/badge/Auth.js-v5-7C3AED?style=for-the-badge&logo=auth0&logoColor=white" alt="Auth.js" />
  <img src="https://img.shields.io/badge/Zod-Validation-3E67B1?style=for-the-badge&logo=zod&logoColor=white" alt="Zod" />
  <img src="https://img.shields.io/badge/Vitest-3-6E9F18?style=for-the-badge&logo=vitest&logoColor=white" alt="Vitest" />
  <img src="https://img.shields.io/badge/License-MIT-green?style=for-the-badge" alt="MIT License" />
</p>

---

## Table of Contents

- [Core Features](#core-features)
- [Tech Stack](#tech-stack)
- [Prerequisites](#prerequisites)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Database Setup](#database-setup)
- [Project Structure](#project-structure)
- [Security & Reliability](#security--reliability)
- [Testing & Verification](#testing--verification)
- [Contributing](#contributing)
- [License](#license)

---

## Core Features

- **Authentication & Account Management:** Sign up, secure sign-in via `Auth.js` and `bcryptjs` hashing, route protection via Next.js 16 `proxy.ts`, and profile settings.
- **Professional Quiz Builder:**
  - Configure quiz title, description, and optional cover image URL.
  - Supports four question types: **Multiple Choice**, **True / False**, **Multiple Select**, and **Direct / Short Written Answer** (open-ended questions such as Why / How / What where participants type their response).
  - Optional model answers for auto-grading direct questions (or open-ended mode), custom points per question, optional explanations, and question reordering.
- **Granular Quiz Settings:**
  - Configurable time limit with a live countdown timer.
  - Randomize question order and answer option order per attempt.
  - Passing score (%) and maximum attempts per participant.
  - Visibility control: `PUBLIC` or `PRIVATE` (signed-in users only).
  - Scheduled availability windows (`startsAt` / `endsAt`).
  - Toggle back-navigation and post-submission explanation visibility.
- **Distraction-Free Participation & Timer:**
  - Unique shareable quiz URLs (`/q/[slug]`).
  - Clean runner UI with progress bar, instant answer auto-save, and automatic submission when time expires.
- **Results & Analytics:**
  - Server-computed scores and percentages with a circular progress ring and detailed answer breakdown.
  - Creator analytics dashboard featuring total participants, completion rate, average score, pass rate, score distribution chart, and per-question accuracy.
- **Bilingual & Theme Support:** Full Arabic (RTL) and English (LTR) switching, plus FOUC-free Light / Dark mode.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Frontend** | Next.js 16 (App Router), React 19, TypeScript |
| **Styling & Icons** | Tailwind CSS v4, Lucide React |
| **Backend** | Next.js Server Actions & Route Handlers |
| **Database & ORM** | PostgreSQL + Prisma ORM (with Migrations) |
| **Auth & Validation** | Auth.js v5 (`next-auth`), `bcryptjs`, Zod |
| **Testing** | Vitest |

---

## Prerequisites

Make sure the following tools are available on your system (Linux / macOS / Windows):

- **Node.js** `20` or higher
- **npm** (bundled with Node.js)
- **PostgreSQL** `15` or higher (installed locally or via **Docker**)

---

## Getting Started

### 1. Clone the Repository & Install Dependencies

```bash
git clone https://github.com/Yahya-Studio/QuizForge.git
cd QuizForge
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env`:

**Linux / macOS:**
```bash
cp .env.example .env
```

**Windows (PowerShell):**
```powershell
Copy-Item .env.example .env
```

### 3. Prepare the Database & Run the App

Follow the [Database Setup](#database-setup) section below, then start the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Environment Variables

| Variable | Description | Default / Example |
| --- | --- | --- |
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://postgres:postgres@localhost:5432/quizforge?schema=public` |
| `AUTH_SECRET` | Secret key for Auth.js sessions (generate with `npx auth secret`) | Random string (32+ characters) |
| `AUTH_TRUST_HOST` | Trust host header for local/reverse-proxy setups | `true` |
| `NEXT_PUBLIC_APP_URL` | Base public URL of the application | `http://localhost:3000` |

---

## Database Setup

### Option A: Quick Start with Docker (Recommended)

```bash
docker compose up -d
```

### Option B: Local PostgreSQL Installation

1. Ensure PostgreSQL is running on your machine.
2. Create an empty database named `quizforge`:
   ```bash
   createdb -U postgres quizforge
   ```
   Or via `psql`:
   ```sql
   CREATE DATABASE quizforge;
   ```
3. Update `DATABASE_URL` in `.env` with your PostgreSQL username, password, and port.

### Run Migrations & Optional Seed

```bash
npx prisma generate
npx prisma migrate dev
```

*(Optional)* Seed a demo creator account (`demo@quizforge.dev` / `DemoPass123`) and sample quiz:

```bash
npx tsx prisma/seed.ts
```

---

## Project Structure

```text
QuizForge/
├── prisma/
│   ├── migrations/              # PostgreSQL migrations
│   ├── schema.prisma            # Database models (User, Quiz, Question, AnswerOption, QuizAttempt, SubmittedAnswer)
│   └── seed.ts                  # Optional demo data seed script
├── src/
│   ├── actions/                 # Server Actions (auth, quiz CRUD, direct question addition)
│   ├── app/
│   │   ├── api/                 # API Routes (Auth.js, start attempt, save answer, submit)
│   │   ├── dashboard/           # Creator dashboard, quiz editor, analytics dashboard
│   │   ├── explore/             # Public quiz directory
│   │   ├── login/               # Sign-in page
│   │   ├── register/            # Sign-up page
│   │   ├── q/[slug]/            # Quiz landing, distraction-free runner, result breakdown
│   │   ├── settings/            # User profile settings
│   │   ├── globals.css          # Theme tokens & Light/Dark mode styles
│   │   └── layout.tsx           # Root layout with RTL/LTR support
│   ├── components/              # Reusable UI components (Navbar, QuizEditor, QuizRunner, QuickAddQuestionDialog...)
│   ├── lib/
│   │   ├── __tests__/           # Unit tests
│   │   ├── attempt-service.ts   # Atomic attempt finalization & concurrency-safe grading
│   │   ├── auth.ts              # Auth.js configuration
│   │   ├── i18n.ts              # Arabic & English translation dictionary
│   │   ├── i18n-server.ts       # Server-side locale helpers
│   │   ├── prisma.ts            # Prisma Client singleton
│   │   ├── quiz-engine.ts       # Grading, shuffling, and availability logic
│   │   └── validations.ts       # Zod validation schemas
│   └── proxy.ts                 # Route protection (Next.js 16 Proxy)
├── .env.example                 # Environment variables template
├── docker-compose.yml           # PostgreSQL container for quick setup
├── LICENSE                      # MIT License
├── README.md                    # Primary documentation (Arabic)
└── README.en.md                 # English documentation
```

---

## Security & Reliability

- **No Answer Leakage:** `isCorrect` and `explanation` fields are stripped on the server and never sent to the client before submission.
- **Server-Side Grading:** All scores, percentages, and pass/fail statuses are computed exclusively on the server.
- **Concurrent Submission Safety:** `finalizeAttempt` uses an atomic `prisma.$transaction` with a conditional `updateMany` (`status = 'IN_PROGRESS'`) to prevent duplicate grading races.
- **Ownership & Input Validation:** Every Server Action and API route validates inputs with `Zod` and enforces resource ownership and quiz availability rules.

---

## Testing & Verification

```bash
# Run unit tests (Vitest)
npm test

# TypeScript type check
npx tsc --noEmit

# Linting (ESLint)
npm run lint

# Production build
npm run build
```

---

## Contributing

Contributions are welcome!

1. Fork the repository.
2. Create a feature branch (`git checkout -b feature/amazing-feature`).
3. Commit your changes (`git commit -m "Add amazing feature"`).
4. Push to the branch (`git push origin feature/amazing-feature`) and open a Pull Request.

---

## License

This project is licensed under the **MIT License** — Copyright (c) 2026 **[Yahya-Studio](https://github.com/Yahya-Studio)**. See [LICENSE](LICENSE) for details.
