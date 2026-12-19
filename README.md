# AI Smart Learning Assistant

Lenovo LEAP AICTE Internship — Milestone 8 Capstone Project  
Aligned with **UN Sustainable Development Goal 4 (SDG 4 — Quality Education)**

## 1. Project Overview

AI Smart Learning Assistant is a full-stack educational web application built to help students study independently with structured explanations, adaptive practice quizzes, validated document summarization, conversational tutoring, and real database-backed progress analytics.

## 2. Features

1. **Landing Page** — Product introduction, feature architecture, workflow overview, and SDG 4 alignment.
2. **Authentication & User Management** — Student registration, login, logout, profile editing, password updates, and strict per-user data isolation.
3. **Student Dashboard** — Live SQLite KPIs, Recharts score trends and activity distribution, recent timeline, and recommended study focus with honest empty states.
4. **AI Learning Chatbot** — Gemini-powered multi-turn tutoring with saved conversation threads, safe markdown/code blocks, and copy controls.
5. **Topic Explainer** — Structured guides calibrated to Beginner, Intermediate, and Advanced depth with overview, concepts, practical examples, takeaways, revision notes, and FAQs.
6. **Quiz Generator** — Multiple-choice practice assessments (3–10 questions) with progress navigation, server-locked answer keys until submission, automatic scoring, and detailed explanations.
7. **Study Material Summarizer** — Validated PDF (`.pdf`) and TXT (`.txt`) uploads (up to 10 MB) with extracted preview, executive summary, important points, chapter summaries, revision notes, and practice questions.
8. **Personalized Study Recommendations** — Analyzes real quiz scores and studied topics to identify weak areas, revision priorities, strong topics, and untested studied topics.
9. **Learning History** — Searchable, filterable, clearable chronological archive of all saved activities.
10. **About Project** — Capstone context, SDG 4 alignment, technology stack, and database schema reference.

## 3. Technology Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Framer Motion, Recharts, Lucide React
- **Backend:** Node.js 22, Express, TypeScript, Zod validation, Multer file uploads
- **AI Integration:** Official `@google/genai` SDK (`ai.interactions.create`, model `gemini-helium`, server-side only)
- **Database:** SQLite (`node:sqlite`, WAL mode, foreign keys enforced, parameterized queries)
- **Document Processing:** `unpdf` for PDF text extraction and UTF-8 parsing for `.txt`
- **Testing & CI:** Node built-in test runner (`tsx --test`) and GitHub Actions (`.github/workflows/ci.yml`)

## 4. Project Structure

```text
ai-smart-learning-assistant/
├── .github/
│   └── workflows/
│       └── ci.yml
├── docs/
│   ├── API.md
│   ├── ARCHITECTURE.md
│   └── DEPLOYMENT.md
├── server/
│   ├── middleware/
│   │   └── auth.ts
│   ├── routes/
│   │   ├── auth.ts
│   │   └── learning.ts
│   ├── services/
│   │   └── gemini.ts
│   ├── types/
│   │   └── node-sqlite.d.ts
│   └── utils/
│       ├── analytics.ts
│       ├── analytics.test.ts
│       ├── documents.ts
│       ├── documents.test.ts
│       ├── security.ts
│       └── security.test.ts
├── src/
│   ├── assets/
│   │   └── images/
│   │       ├── auth_study_editorial_1797679252203.jpg
│   │       ├── capstone_research_desk_1797679250192.jpg
│   │       ├── hero_learning_workspace_1797679253978.jpg
│   │       └── sdg4_education_impact_1797679254083.jpg
│   ├── components/
│   │   ├── ImageWithFallback.tsx
│   │   └── RichText.tsx
│   ├── context/
│   │   └── AuthContext.tsx
│   ├── layouts/
│   │   └── AppShell.tsx
│   ├── pages/
│   │   ├── AboutPage.tsx
│   │   ├── AuthPage.tsx
│   │   ├── ChatbotPage.tsx
│   │   ├── DashboardPage.tsx
│   │   ├── HistoryPage.tsx
│   │   ├── LandingPage.tsx
│   │   ├── ProfilePage.tsx
│   │   ├── QuizGeneratorPage.tsx
│   │   ├── RecommendationsPage.tsx
│   │   ├── SummarizerPage.tsx
│   │   └── TopicExplainerPage.tsx
│   ├── services/
│   │   └── api.ts
│   ├── types/
│   │   └── index.ts
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── .dockerignore
├── .env.example
├── .gitignore
├── CAPSTONE_REPORT.md
├── CONTRIBUTING.md
├── Dockerfile
├── index.html
├── LICENSE
├── metadata.json
├── package.json
├── README.md
├── server.ts
├── tsconfig.json
└── vite.config.ts
```

## 5. Installation & Configuration

### Prerequisites
- Node.js 22.5+ (Node.js 22 LTS recommended)
- npm (or Bun)
- A Google Gemini API key

### Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Create your local environment file from the template:
   ```bash
   cp .env.example .env
   ```

3. Set `GEMINI_API_KEY` inside `.env`.

## 6. Running the Project

### Development (Express + SQLite + Vite on port 3000)
```bash
npm run dev
```

### Production Build & Start
```bash
npm run build
NODE_ENV=production npm start
```

Open `http://localhost:3000` in your browser.

## 7. Testing & Type Checking

```bash
npm run lint
npm test
npm run build
```

Unit tests cover quiz scoring and feedback bands, recommendation ranking and insufficient-data detection, upload validation and text extraction, password hashing, session token hashing, and input sanitization.

## 8. Deployment

See [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) for Docker and Node.js 22 deployment instructions, including persistent volume mounting for `data/learning_assistant.db`.

## 9. Docker

Build and run the container (provide the Gemini key through your deployment secret store):

```bash
docker build -t ai-smart-learning-assistant .
docker run --rm -p 3000:3000 -e GEMINI_API_KEY="$GEMINI_API_KEY" -v learning-data:/app/data ai-smart-learning-assistant
```

The SQLite database is stored under `data/`; mount that directory as persistent storage.

## 10. Additional Documentation

- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — System layers and security controls
- [`docs/API.md`](docs/API.md) — Complete REST API reference
- [`CAPSTONE_REPORT.md`](CAPSTONE_REPORT.md) — Lenovo LEAP AICTE Internship Milestone 8 academic report
- [`CONTRIBUTING.md`](CONTRIBUTING.md) — Contributor workflow and checklist
- [`LICENSE`](LICENSE) — MIT License
- [`SECURITY.md`](SECURITY.md) — Security reporting and deployment checklist
