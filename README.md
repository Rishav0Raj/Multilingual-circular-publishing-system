# Circular Publishing System

Next.js 14 (App Router, JavaScript) + MongoDB. Upload circulars, AI-translate them, have human reviewers verify each language, publish to state portals.

## Run
1. Install Node.js 22.12+ and Docker.
2. `docker compose up -d`   (starts MongoDB; or point MONGODB_URI at MongoDB Atlas)
3. `npm install`
4. `npm run seed`          (states, departments, one user per role)
5. `npm run dev`           → http://localhost:3000

Dev logins (password `ChangeMe@123`, set by SEED_PASSWORD):
`admin@example.gov.in` · `official@example.gov.in` · `reviewer.pa@example.gov.in` · `reviewer.hi@example.gov.in`

## Try the full workflow
1. Sign in as official → Upload document (PDF or DOCX with text), choose Punjab + target languages (e.g. Punjabi, Hindi).
2. Translations run in the background; the document page updates automatically.
3. Sign in as the matching reviewer → Reviews → edit blocks → Approve.
4. Sign in as admin (has publish rights) → Documents → Publish once all languages are approved.
5. Open /portal → Punjab → language → search and read the document.

## Real AI translation
Set in `.env.local`: `AI_MODE=gemini` and `GEMINI_API_KEY=...` (https://aistudio.google.com/apikey). Default `mock` mode returns text labelled "DEV MOCK - NOT A REAL TRANSLATION".

## Security notes
HTTP-only JWT cookie; every API route checks role server-side (`lib/api.js` guard); passwords hashed with bcrypt; login rate limit; file type, size and magic-byte checks; append-only hash-chained audit log; unapproved translations are never served publicly.
Change JWT_SECRET before any real deployment.

## Not included in this version
Redis/BullMQ queue (translation runs in-process in the background), OCR for scanned PDFs, legacy .doc, S3 storage (files saved in ./uploads), PDF/ZIP/QR generation (portal pages print to PDF), email and forgot-password, scheduled publishing, semantic search, Recharts analytics, audit-log viewer UI, shadcn/ui.
