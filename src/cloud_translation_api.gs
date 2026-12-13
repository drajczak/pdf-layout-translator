// ==========================================
// CLOUD TRANSLATION API v3 (Document Translation)
// ==========================================

const RETRYABLE_STATUS_CODES_ = [429, 500, 502, 503, 504];
const RETRY_DELAYS_MS_ = [1000, 2000, 4000];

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
 * Formats a Cloud Translation API error response into a user-friendly message.
 *
 * @param {number} statusCode - HTTP status code.
 * @param {string} responseText - Raw HTTP response body.
 * @returns {Error} Mapped Error instance.
 */
function formatApiError_(statusCode, responseText) {
  let apiMessage = '';
  let apiStatus = '';

  try {
    const parsed = JSON.parse(responseText);
    if (parsed && parsed.error) {
      apiMessage = parsed.error.message || '';
      apiStatus = parsed.error.status || '';
    }
  } catch (e) {
    // Non-JSON error body; keep fallback message
  }

  const detail = apiStatus && apiMessage
    ? `${apiStatus}: ${apiMessage}`
    : (apiMessage || `HTTP ${statusCode}`);

  if (statusCode === 403) {
    return new Error(
      `Access denied (HTTP 403). Ensure your account has IAM role roles/cloudtranslate.user ` +
      `and Cloud Translation API is enabled. (${detail})`
    );
  }
  if (statusCode === 429) {
    return new Error(
      `Cloud Translation API quota exceeded (HTTP 429). Check billing or IAM quotas. (${detail})`
    );
  }
  if (statusCode === 400) {
    return new Error(
      `Invalid translation request (HTTP 400): unsupported file, page limit exceeded, ` +
      `or identical source and target language. (${detail})`
    );
  }
  return new Error(`Cloud Translation API returned HTTP ${statusCode} (${detail}).`);
}

/**
 * Sends a document to Google Cloud Translation API v3 (`translateDocument`)
 * with exponential backoff retries on transient errors.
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

  const maxAttempts = 3;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const response = UrlFetchApp.fetch(url, options);
    const responseCode = response.getResponseCode();
    const responseText = response.getContentText();

    if (responseCode === 200) {
      let jsonResponse;
      try {
        jsonResponse = JSON.parse(responseText);
      } catch (parseErr) {
        throw new Error(`Invalid JSON response from Cloud Translation API: ${parseErr.message}`);
      }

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

    console.error(`Cloud Translation API Error (attempt ${attempt + 1}/${maxAttempts}, HTTP ${responseCode}):`, responseText);

    const isRetryable = RETRYABLE_STATUS_CODES_.includes(responseCode);
    if (!isRetryable || attempt === maxAttempts - 1) {
      throw formatApiError_(responseCode, responseText);
    }

    Utilities.sleep(RETRY_DELAYS_MS_[attempt]);
  }

  throw new Error('Cloud Translation API failed after maximum retry attempts.');
}
