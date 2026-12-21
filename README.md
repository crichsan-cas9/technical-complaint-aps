# TCMS Frontend — Milestone 2

React + TypeScript + Vite frontend for the Technical Complaint Management System.

## Included in this milestone
- Responsive application shell and sidebar navigation.
- Dashboard KPI cards.
- Complaint category distribution chart.
- Top customer institution chart.
- Recent complaint table.
- Complaint list with search, status/category/date filters, CSV export, and read-only detail drawer.
- Centralized Apps Script endpoint in `src/config.ts`.

Master data pages and complaint create/edit/delete workflows are intentionally scheduled for Milestones 3–4.

## Connect to your existing Apps Script
1. Open `src/config.ts`.
2. Replace `PASTE_YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL_HERE` with the deployed Web App URL ending in `/exec`.
3. Keep the URL in this single file; do not paste it in multiple components.
4. Run `npm install` then `npm run build`.
5. Push the folder to GitHub and import the repository into Vercel. Framework preset: Vite; build command: `npm run build`; output directory: `dist`.

## API compatibility
This milestone reads from the Milestone 1 endpoints:
- `?action=ping&callback=...`
- `?action=dashboard&callback=...`
- `?action=list&entity=complaints&callback=...`

Reads use JSONP because Apps Script ContentService does not provide configurable CORS headers. The frontend does not yet write data; create/update/delete transport and workflows will be implemented and tested in the next milestones.

## Notes
- No demo complaint data is inserted. Empty database states are displayed until real records exist.
- Simple access is retained; there is no individual login in this milestone.
- The sidebar shows future modules as `SOON`; they will be enabled in later milestones.
