// ==========================================
// CLOUD TRANSLATION API v3 (Document Translation)
// ==========================================

/**
 * Reads GCP_PROJECT_ID from Apps Script Script Properties.
 * Set via: Project Settings -> Script Properties -> Add script property `GCP_PROJECT_ID`.
 *
 * @returns {string} Configured Google Cloud Project ID.
 */
function getGcpProjectId_() {
  const projectId = PropertiesService.getScriptProperties().getProperty('GCP_PROJECT_ID');
  if (!projectId) {
    throw new Error(
      'Missing Script Property: GCP_PROJECT_ID. ' +
      'Configure it in Apps Script under Project Settings -> Script Properties.'
    );
  }
  return projectId.trim();
}

/**
 * Reads TRANSLATION_LOCATION from Apps Script Script Properties.
 * Defaults to 'global'. Regional endpoints (e.g. 'us-central1') can be configured if needed.
 *
 * @returns {string} Configured Cloud Translation location.
 */
function getTranslationLocation_() {
  const location = PropertiesService.getScriptProperties().getProperty('TRANSLATION_LOCATION');
  return location && location.trim() ? location.trim() : 'global';
}

/**
 * Reads NATIVE_PDF_ONLY from Apps Script Script Properties.
 * Defaults to true (limits native PDFs to 300 pages; false enables scanned PDFs up to 20 pages).
 *
 * @returns {boolean} Whether to translate native PDF content only.
 */
function getNativePdfOnly_() {
  const raw = PropertiesService.getScriptProperties().getProperty('NATIVE_PDF_ONLY');
  if (!raw || !raw.trim()) {
    return true;
  }
  return raw.trim().toLowerCase() !== 'false';
}

/**
 * Sends a document to Google Cloud Translation API v3 (`translateDocument`)
 * to preserve original tables, diagrams, and page layout.
 *
 * @param {string} base64Data - Base64-encoded file.
 * @param {string} mimeType - MIME type of the input document.
 * @param {string} [targetLang='pl'] - Target language code.
 * @param {string} [sourceLang='auto'] - Optional source language code ('auto' omits field).
 * @returns {{base64: string, mimeType: string}} Translated document payload and MIME type.
 */
function translateDocument_(base64Data, mimeType, targetLang, sourceLang) {
  const projectId = getGcpProjectId_();
  const location = getTranslationLocation_();
  const url = `https://translation.googleapis.com/v3/projects/${projectId}/locations/${location}:translateDocument`;
  const token = ScriptApp.getOAuthToken();
  const resolvedMime = mimeType || 'application/pdf';

  const payload = {
    targetLanguageCode: targetLang || 'pl',
    documentInputConfig: {
      content: base64Data,
      mimeType: resolvedMime
    }
  };

  if (sourceLang && sourceLang !== 'auto') {
    payload.sourceLanguageCode = sourceLang;
  }

  if (resolvedMime === 'application/pdf') {
    payload.isTranslateNativePdfOnly = getNativePdfOnly_();
  }

  const options = {
    method: 'post',
    contentType: 'application/json',
    headers: {
      Authorization: 'Bearer ' + token
    },
    payload: JSON.stringify(payload),
    muteHttpExceptions: true
  };

  const response = UrlFetchApp.fetch(url, options);
  const responseCode = response.getResponseCode();
  const responseText = response.getContentText();

  if (responseCode !== 200) {
    console.error('Cloud Translation API Error:', responseText);
    if (responseCode === 429) {
      throw new Error(
        'Google Cloud Translation API quota exceeded (HTTP 429). ' +
        'Check billing or increase quotas in IAM & Admin -> Quotas.'
      );
    }
    throw new Error(`Cloud Translation API returned HTTP ${responseCode}: ${responseText}`);
  }

  const jsonResponse = JSON.parse(responseText);
  const docTranslation = jsonResponse.documentTranslation;
  const outputs = docTranslation && docTranslation.byteStreamOutputs;
  if (outputs && outputs.length > 0) {
    return {
      base64: outputs[0],
      mimeType: docTranslation.mimeType || resolvedMime
    };
  }

  throw new Error('API response did not contain translated document byteStreamOutputs.');
}
