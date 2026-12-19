# Capstone Project Report: AI Smart Learning Assistant

**Program:** Lenovo LEAP AICTE Internship — Milestone 8 Capstone  
**Aligned Goal:** United Nations Sustainable Development Goal 4 (SDG 4 — Quality Education)

## 1. Abstract

AI Smart Learning Assistant is a production-oriented full-stack web application designed to support independent, equitable academic study. By integrating the Google Gemini API with a persistent SQLite relational database, the platform unifies conversational tutoring, multi-level topic explanations, server-graded practice quizzes, validated PDF/TXT summarization, and performance-driven revision recommendations inside a single distraction-free interface.

## 2. Problem Statement

Higher-education and self-directed learners frequently encounter three barriers outside the classroom: limited access to tailored explanations matched to their current level, lack of immediate formative assessment with explanatory feedback, and cognitive overload when reviewing long lecture documents. Existing standalone tools fragment these workflows and rarely preserve longitudinal study metrics.

## 3. Objectives

1. Provide a secure, account-isolated study workspace where every student owns their private learning data.
2. Deliver structured academic explanations calibrated to Beginner, Intermediate, and Advanced proficiency levels.
3. Implement fair multiple-choice assessment workflows whose answer keys stay locked on the server until submission.
4. Enable real document upload validation and text extraction for PDF and TXT materials without fabricating summaries on failures.
5. Analyze real quiz scores and studied topics to identify revision priorities while transparently stating when insufficient data exists.

## 4. Application Modules

- **Student Authentication & Profile:** Registration, login, logout, salted scrypt password hashing, profile editing, and password rotation.
- **Student Dashboard:** Real-time SQLite aggregations for questions asked, quizzes completed, average score, topics studied, Recharts trend visualizations, and recent activity.
- **AI Learning Chatbot:** Multi-turn Gemini tutoring with persistent conversation threads, formatted code blocks, and copy actions.
- **AI Topic Explainer:** Schema-validated guides with overview, detailed explanation, concepts, practical examples, takeaways, revision notes, and FAQs.
- **AI Quiz Generator:** Interactive question runner, progress indicator, post-submission scoring, feedback bands, and saved attempt reviews.
- **Study Material Summarizer:** Server-side extraction via `unpdf` with explicit error handling for unsupported, empty, oversized, or scanned PDFs.
- **Personalized Study Recommendations:** Deterministic analysis identifying weak topics (<75%), revision priorities (High/Medium/Low), strong topics, and untested topics.
- **Learning History:** Searchable and filterable chronological log of every saved learning action.

## 5. System Architecture & Technology Stack

- **Presentation Layer:** React 19, TypeScript, Vite, Tailwind CSS v4, Framer Motion, Recharts, Lucide React.
- **Application & API Layer:** Node.js 22, Express, TypeScript, Zod request validation, Multer memory uploads.
- **Intelligence Layer:** Official `@google/genai` SDK calling `ai.interactions.create` (`gemini-helium`) strictly from server routes.
- **Persistence Layer:** SQLite (`node:sqlite`, WAL mode, foreign keys enforced) storing normalized records across 9 relational tables (`users`, `sessions`, `chat_sessions`, `chat_history`, `topics_studied`, `quiz_attempts`, `quiz_questions`, `study_summaries`, `learning_activity`).

## 6. Verification & Quality Assurance

- **Unit Testing:** Automated tests (`npm test`) validate quiz scoring, recommendation ranking, insufficient-data thresholds, upload format/size validation, TXT extraction, and cryptographic password/session hashing.
- **Security Controls:** Server-only API key access, parameterized SQL statements, CSRF validation on cookie mutations, safe React markdown rendering (no raw HTML injection), and strict per-user authorization checks on every protected route.

## 7. Conclusion & Future Scope

AI Smart Learning Assistant demonstrates how modern full-stack engineering and structured generative AI can reinforce UN SDG 4 by turning static coursework into interactive, measurable self-study workflows. Future enhancements include OCR support for scanned lecture PDFs, spaced-repetition flashcards derived from missed quiz items, and downloadable revision packets.
