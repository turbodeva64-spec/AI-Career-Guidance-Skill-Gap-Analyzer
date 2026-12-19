# Contributing

Thank you for your interest in contributing to **AI Smart Learning Assistant**.

## Local Development Workflow

1. Fork and clone the repository.
2. Copy `.env.example` to `.env` and configure `GEMINI_API_KEY`.
3. Install packages with `npm install`.
4. Start the full-stack dev server with `npm run dev` (serves on `http://localhost:3000`).

## Code Quality Checks

Before opening a pull request, ensure all checks pass locally:

```bash
npm run lint
npm test
npm run build
```

## Guidelines

- Keep API credentials strictly in server-side environment variables (`process.env`). Never expose secrets to client code.
- Use parameterized SQL statements for every query in `server/`.
- Never commit `.env`, `data/` SQLite database files, `node_modules/`, or `dist/`.
- Keep pure business logic decoupled so it can be unit-tested with `node:test`.
- Add or update unit tests when modifying quiz scoring, recommendations, upload validation, or security helpers.
