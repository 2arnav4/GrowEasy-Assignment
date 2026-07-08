# Required Changes Plan

This document lists the remaining assignment-alignment changes and the intended code modifications. The live deploy link in `README.md` will stay as a placeholder until deployment is ready.

## 1. Enforce Gemini-only import flow

Status: completed.

Implementation:
- Remove the rule-based demo mapper and all automatic fallback behavior.
- Require `GEMINI_API_KEY` for `/api/import`.
- Return a clear SSE error if the API key is missing or Gemini processing fails.
- Keep Gemini model retry/fallback only between Gemini model names.

Code changes:
- `backend/routes/importRoute.js`: remove `demoMapRows`, require AI availability, and always return `mode: "gemini-ai"` on success.
- `backend/services/aiService.js`: remove demo fallback messaging.
- `backend/index.js`: report `missing-api-key` instead of `demo`.
- Delete `backend/services/demoMapper.js`.

## 2. Add backend validation after Gemini response

Implementation:
- Validate every AI-returned record before sending it to the frontend.
- Ensure all CRM fields exist and are strings.
- Force `crm_status` to one of:
  - `GOOD_LEAD_FOLLOW_UP`
  - `DID_NOT_CONNECT`
  - `BAD_LEAD`
  - `SALE_DONE`
- Force `data_source` to one of:
  - `leads_on_demand`
  - `meridian_tower`
  - `eden_park`
  - `varah_swamy`
  - `sarjapur_plots`
- Set invalid enum values to an empty string.
- Skip any record with both `email` and `mobile_without_country_code` empty.
- Normalize invalid or missing fields to `""`.

Code changes:
- `backend/services/aiService.js`: add helper functions such as `sanitizeRecord`, `isAllowedStatus`, `isAllowedSource`, and `shouldSkipRecord`.
- Use those helpers inside `processWithAI()` after JSON parsing.

## 3. Fix CSV preview to show all columns

Implementation:
- The preview table should use all uploaded CSV headers.
- Horizontal scroll already exists, so the table can safely display wide CSVs.

Code changes:
- `frontend/src/components/steps/CSVImportModal.tsx`: replace `headers.slice(0, 5)` with `headers` in the preview table header and body.
- Remove the same limitation from any unused older preview component if kept.

## 4. Fix assignment wording in the upload modal

Implementation:
- Remove “Required headers” language.
- Make copy clear that the app accepts messy CSVs and maps unknown columns with AI.
- Keep a sample CSV button, but present it as an example, not as a required format.

Code changes:
- `frontend/src/components/steps/CSVImportModal.tsx`: change the helper text under the drop zone.
- Recommended wording: `No fixed headers required. Upload any CSV with lead data; AI maps the columns into GrowEasy CRM fields.`

## 5. Rename confirm action button

Implementation:
- After a file has already been uploaded and previewed, the primary action should say `Confirm Import`.
- Before a file is selected, the disabled button can remain generic or say `Select CSV First`.

Code changes:
- `frontend/src/components/steps/CSVImportModal.tsx`: render button text conditionally:
  - no file: `Select CSV First`
  - file uploaded: `Confirm Import`
- `frontend/src/components/steps/PreviewStep.tsx`: if this unused component remains, change its confirm button from `Upload File` to `Confirm Import`.

## 6. Fix frontend lint errors

Implementation:
- Remove synchronous state updates from the effect flagged by React lint.
- Remove unused variables.
- Keep behavior the same: after import completes, close modal and show Manage Leads.

Code changes:
- `frontend/src/app/page.tsx`: replace the `useEffect` navigation pattern with an explicit callback passed to the modal, or defer the state update safely.
- `frontend/src/components/steps/CSVImportModal.tsx`: remove unused `progress` and `logs` variables in `renderImporting`.
- `frontend/src/components/ui/Sidebar.tsx`: remove unused `isLeadSourcesActive`.

## 7. Update README without changing deploy placeholder

Implementation:
- Keep `**Live Demo**: [Deployed URL]`.
- Remove or reduce demo-mode claims.
- Correct the frontend version from Next.js 15 to Next.js 16.
- Make `GEMINI_API_KEY` required.
- Align backend port documentation with the actual app configuration.

Code changes:
- `README.md`: update features, tech stack, environment instructions, and API behavior.
- `backend/.env.example`: align `PORT` with README and frontend proxy.

## 8. Remove stale generated/default files from the submitted repo

Implementation:
- Remove files that make the project look scaffolded or assistant-generated unless they are intentionally needed.
- Keep only source, sample CSVs, README, and necessary configuration.

Code changes:
- Delete or rewrite `frontend/README.md`.
- Consider deleting `frontend/AGENTS.md` and `frontend/CLAUDE.md`.
- Consider deleting `stitch_pixel_perfect_ui_replication/` if it is not needed for submission.

## 9. Remove invented/non-assignment UI metrics

Implementation:
- Results screen should focus on imported/skipped records and CRM data.
- Remove “Conversion Est.”, “Quality”, and `A/P` labels because they are not produced by the import logic or requested in the assignment.

Code changes:
- `frontend/src/components/steps/ResultStep.tsx`: replace the fourth stat card with a real assignment-relevant metric, such as `Total Rows`.
- Remove `Quality` and `Lead` columns from the table, or replace them with real CRM fields like `data_source` and `lead_owner`.

## 10. Optional bonus improvements

Implementation:
- Add small tests for backend sanitization and skip behavior.
- Add Docker only after core requirements are clean.
- Add virtualized table only if large CSV performance becomes an issue.

Code changes:
- Add a test runner and focused backend tests around `processWithAI()` sanitization helpers.
- Add `Dockerfile` and `docker-compose.yml` only after the app runs cleanly without them.
