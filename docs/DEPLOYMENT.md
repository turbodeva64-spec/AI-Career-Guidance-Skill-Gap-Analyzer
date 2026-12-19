# Deployment Guide

## Environment Variables

Configure these variables in your hosting environment (never commit real values to Git):

| Variable | Required | Description |
| --- | --- | --- |
| `GEMINI_API_KEY` | Yes (for AI features) | Server-side Google Gemini API key |
| `APP_URL` | Optional | Public origin URL of the deployed application |
| `PORT` | Optional | HTTP listening port (defaults to `3000`) |
| `NODE_ENV` | Production | Set to `production` to serve built `dist/` assets |

## Option 1: Docker

Build and run the multi-stage container image with a mounted volume so SQLite data persists across container restarts:

```bash
docker build -t ai-smart-learning-assistant .
docker run -d \
  --name learning-assistant \
  -p 3000:3000 \
  -e GEMINI_API_KEY="YOUR_API_KEY" \
  -v $(pwd)/data:/app/data \
  ai-smart-learning-assistant
```

Verify health:

```bash
curl http://localhost:3000/api/health
```

## Option 2: Direct Node.js 22 Host

```bash
npm install
npm run build
NODE_ENV=production GEMINI_API_KEY="YOUR_API_KEY" npm start
```

## Persistence & Backups

The application stores records in `data/learning_assistant.db` (WAL mode). On ephemeral cloud containers, mount persistent storage at `/app/data` or schedule regular SQLite backups.
