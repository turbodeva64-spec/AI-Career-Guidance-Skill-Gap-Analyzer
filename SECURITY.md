# Security Policy

## Reporting a vulnerability

Please do not report security vulnerabilities in public issues. Contact the repository maintainer privately with a description, reproduction steps, and potential impact. Do not include real credentials or personal data in reports.

## Deployment checklist

- Keep `GEMINI_API_KEY` and all secrets in environment variables or a secret manager.
- Never commit `.env`, database files, uploaded documents, or session data.
- Use HTTPS in production and set `APP_URL` to the canonical public origin.
- Keep Node.js and dependencies updated.
- Restrict access to persistent database and upload storage.
