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
 * Sends a raw PDF/image to Google Cloud Translation API v3 (`translateDocument`)
 * to preserve original tables, diagrams, and page layout.
 *
 * @param {string} base64Data - Base64-encoded file.
 * @param {string} mimeType - MIME type (default: application/pdf).
 * @param {string} [targetLang='pl'] - Target language code.
 * @returns {string} Base64-encoded translated PDF.
 */
function translatePdfDocument(base64Data, mimeType, targetLang) {
  const projectId = getGcpProjectId_();
  const url = `https://translation.googleapis.com/v3/projects/${projectId}/locations/global:translateDocument`;
  const token = ScriptApp.getOAuthToken();

  const payload = {
    targetLanguageCode: targetLang || 'pl',
    documentInputConfig: {
      content: base64Data,
      mimeType: mimeType || 'application/pdf'
    }
  };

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
  const outputs = jsonResponse.documentTranslation && jsonResponse.documentTranslation.byteStreamOutputs;
  if (outputs && outputs.length > 0) {
    return outputs[0];
  }

  throw new Error('API response did not contain translated document byteStreamOutputs.');
}
