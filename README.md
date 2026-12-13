<p align="left">
  <img src="assets/nordic-heavy-logo.jpg" alt="Nordic Heavy Equipment (demo brand logo)" width="140" />
</p>

[![CI](https://github.com/drajczak/pdf-layout-translator/actions/workflows/ci.yml/badge.svg)](https://github.com/drajczak/pdf-layout-translator/actions/workflows/ci.yml)
[![Live demo](https://img.shields.io/badge/demo-live-3b82f6)](https://drajczak.github.io/pdf-layout-translator/)

# PDF Layout Translator (Google Apps Script + Cloud Translation v3)

> **Anonymized public portfolio project** (part of the *Nordic Heavy Equipment Sp. z o.o.* demo suite; uses the demo brand logo above) — a Google Sheets modal add-on for translating technical manuals, datasheets, and tender documents while preserving tables, diagrams, and page layout.

**▶ [Try the live demo](https://drajczak.github.io/pdf-layout-translator/)** (Local Preview Mode: no files are uploaded or translated.)

![PDF Layout Translator UI](assets/thumbnail.jpg)

---

## Features

- **Layout-Preserving Document Translation:** Uses Google Cloud Translation API v3 (`translateDocument`) for **PDF, DOCX, PPTX, and XLSX** files.
- **Source & Target Language Selection:** Supports target languages (`PL`, `EN`, `DE`, `FR`) and optional source language selection (`Auto-detect` or explicit `PL`, `EN`, `DE`, `FR`).
- **Client & Server Validation:** Validates file format (MIME + extension fallback), decoded size (max 20 MB), language whitelists, and rejects identical source/target languages before calling the API.
- **Resilient Retries:** Retries transient `429`, `500`, `502`, `503`, and `504` responses with exponential backoff (`1s`, `2s`, `4s`).
- **Zero-Secret Configuration:** Reads settings from `PropertiesService.getScriptProperties()` and authenticates with `ScriptApp.getOAuthToken()`.
- **Local Browser Preview Mode:** Open `src/ui.html` directly in any browser to test drag-and-drop and Blob downloads offline without Apps Script.

---

## Supported Formats & Limits

| Format | MIME Type | Max Size | Page Limit |
|---|---|---|---|
| **PDF (native)** | `application/pdf` | 20 MB | 300 pages (`NATIVE_PDF_ONLY=true`, default) |
| **PDF (scanned)** | `application/pdf` | 20 MB | 20 pages (`NATIVE_PDF_ONLY=false`) |
| **DOCX** | `application/vnd.openxmlformats-officedocument.wordprocessingml.document` | 20 MB | N/A (size-limited) |
| **PPTX** | `application/vnd.openxmlformats-officedocument.presentationml.presentation` | 20 MB | N/A (size-limited) |
| **XLSX** | `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet` | 20 MB | N/A (size-limited) |

> **Layout fidelity note:** Complex PDF layouts (dense tables, multi-column pages, charts with legends) can lose some formatting during translation. DOCX and PPTX files generally preserve layout better than PDFs.

---

## Configuration (Script Properties)

Configure these in **Apps Script Editor → Project Settings → Script Properties**:

| Property | Required | Default | Description |
|---|---|---|---|
| `GCP_PROJECT_ID` | **Yes** | — | Google Cloud Project ID with Cloud Translation API enabled. |
| `TRANSLATION_LOCATION` | No | `global` | API location (`global` or regional, e.g. `us-central1`). Google Cloud docs examples often use regional endpoints such as `us-central1` — set this property if `global` returns an error. |
| `NATIVE_PDF_ONLY` | No | `true` | `true` translates native PDF text (up to 300 pages, skips scanned images); `false` enables OCR for scanned PDFs (up to 20 pages). Ignored for non-PDF files. |

---

## Permissions & Billing

- **User-Delegated OAuth:** The add-on calls `ScriptApp.getOAuthToken()`, meaning requests run under the identity of the Google Workspace user who opens the dialog.
- **IAM Requirement:** Each user must hold the `roles/cloudtranslate.user` IAM role on the configured `GCP_PROJECT_ID`. Translation charges are billed to that GCP project.
- **Least-Privilege OAuth Scopes (`src/appsscript.json`):**
  - `https://www.googleapis.com/auth/script.external_request` — allows `UrlFetchApp.fetch()` to call the Cloud Translation v3 endpoint.
  - `https://www.googleapis.com/auth/cloud-translation` — grants access to Cloud Translation API v3 without broad `cloud-platform` permissions.
  - `https://www.googleapis.com/auth/script.container.ui` — allows rendering the HTML modal dialog inside Google Sheets.
  - *(Note: If your Apps Script environment prompts for a Sheets scope when calling `SpreadsheetApp.getUi()`, add `https://www.googleapis.com/auth/spreadsheets.currentonly` rather than the full `spreadsheets` scope.)*

---

## Architecture

```
Google Sheets Custom Menu (src/main.gs: onOpen -> openTranslatorPanel)
        │
        ▼
  Modal Dialog (src/ui.html: drag & drop, Blob download, Local Preview Mode)
        │  google.script.run.processLocalFile(base64, name, mimeType, targetLang, sourceLang)
        ▼
  src/main.gs (public entrypoint)
        │
        ▼
  src/pdf_processor.gs: processDocument_()
        ├── src/config.gs (SUPPORTED_FORMATS, lang whitelists, MAX_FILE_BYTES)
        ├── src/validation.gs (validateMimeType_, validateLang_, validateSize_, buildOutputFilename_)
        └── src/cloud_translation_api.gs: translateDocument_()
              • Reads GCP_PROJECT_ID, TRANSLATION_LOCATION, NATIVE_PDF_ONLY
              • Calls Cloud Translation v3 :translateDocument with backoff retries
              • Returns translated base64 + output mimeType
```

---

## Deployment (`clasp`)

1. Enable **Cloud Translation API** in your GCP project and link your Apps Script project to it.
2. Copy `.clasp.json.example` to `.clasp.json`, add your `scriptId`, and push:
   ```bash
   cp .clasp.json.example .clasp.json
   clasp push
   ```
3. Set `GCP_PROJECT_ID` (and optionally `TRANSLATION_LOCATION`, `NATIVE_PDF_ONLY`) in **Project Settings → Script Properties**.
4. Reload the bound Google Sheet and open **🌐 PDF Layout Translator → Open Translator Panel**.

---

## Development

Tests run locally in Node.js using Jest + `vm` mocks for Apps Script globals (`.claspignore` ensures only `src/*.gs`, `src/ui.html`, and `src/appsscript.json` are pushed by `clasp`):

```bash
npm ci
npm run lint
npm test
```

---

## Troubleshooting

- **HTTP 403 (Access Denied):** Ensure Cloud Translation API is enabled on `GCP_PROJECT_ID` and the active user has `roles/cloudtranslate.user`.
- **HTTP 429 (Quota / Billing):** Billing is not linked to the GCP project or the per-minute/daily quota was exceeded even after 3 retry attempts.
- **HTTP 400 (Invalid Request):** Common causes are exceeding the page limit (300 native / 20 scanned), an unsupported/corrupted file, or setting `sourceLang === targetLang`.
- **Location error (`global` vs regional):** If `:translateDocument` rejects `global`, set `TRANSLATION_LOCATION` to a supported regional endpoint such as `us-central1` in Script Properties.
