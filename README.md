# TCMS Milestone 3 — Modular Complaint CRUD

## What changed
- Complaint creation, editing, detail view, soft-delete, filters, CSV export and dashboard remain available.
- Frontend is now modular: `src/pages/ComplaintWorkspace.tsx`, `src/components/ui.tsx`, `src/services/api.ts`, `src/styles/`.
- `src/App.tsx` is a small application entry component.
- `src/config.ts` remains the single place for the Apps Script Web App URL.

## Setup
1. Copy the project into your existing GitHub repository.
2. Preserve your active Apps Script URL in `src/config.ts`.
3. Deploy the matching `backend/Code.gs` as a new Apps Script version if you have not already done so.
4. Run `npm install` then `npm run build`.
5. Push to GitHub and deploy through Vercel.

## Important
This version does not enable Master Data CRUD; that is Milestone 4. Complaint form is available through **Add Complaint** and **New Complaint**. The shared-access mode does not authenticate individual operators.
