<p align="left">
  <img src="assets/nordic-heavy-logo.jpg" alt="Nordic Heavy Equipment" width="140" />
</p>

# PDF Layout Translator (Google Apps Script + Cloud Translation v3)

> **Anonymized public portfolio project** (part of the *Nordic Heavy Equipment Sp. z o.o.* demo suite) — a Google Sheets modal add-on for translating technical manuals, datasheets, and tender PDFs while preserving tables, diagrams, and original page layout.

---

## Features

- **Layout-Preserving Document Translation:** Uses Google Cloud Translation API v3 (`translateDocument`) so multi-column specs, wiring diagrams, and tables stay intact.
- **Zero-Secret Configuration:** Reads `GCP_PROJECT_ID` from `PropertiesService.getScriptProperties()` and authenticates via `ScriptApp.getOAuthToken()` (no hardcoded API keys or project IDs).
- **Multi-Language Support:** Select target language (`PL`, `EN`, `DE`, `FR`) directly in the glassmorphism modal UI.
- **Local Browser Preview Mode:** Open `src/ui.html` directly in any browser to test the drag-and-drop UI offline without deploying to Google Apps Script.

---

## Architecture

```
Google Sheets Custom Menu (onOpen)
        │
        ▼
  Modal Dialog (src/ui.html)
        │  google.script.run.processLocalFile(base64, name, mimeType, targetLang)
        ▼
  src/main.gs ──► src/pdf_processor.gs (MIME validation & output naming)
                        │
                        ▼
                  src/cloud_translation_api.gs
                        • Reads GCP_PROJECT_ID from Script Properties
                        • Calls Cloud Translation v3 :translateDocument
                        • Returns base64 translated PDF -> auto-download
```

---

## Deployment (Google Apps Script + `clasp`)

1. Enable **Cloud Translation API** in your Google Cloud Project and link the Apps Script project to that GCP project.
2. Copy `.clasp.json.example` to `.clasp.json` and replace `REPLACE_WITH_YOUR_APPS_SCRIPT_ID` with your Apps Script ID:
   ```bash
   cp .clasp.json.example .clasp.json
   clasp push
   ```
3. In the Apps Script editor, go to **Project Settings → Script Properties** and add:
   - Key: `GCP_PROJECT_ID`
   - Value: `<your-gcp-project-id>`
4. Reload the bound Google Sheet and open **🌐 PDF Layout Translator → Open Translator Panel**.

---

## Local UI Preview (No GCP Required)

Open `src/ui.html` directly in your browser to preview the interface and test the upload/download flow in **Local Preview Mode** (or capture screenshots for documentation).
