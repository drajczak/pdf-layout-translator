// ==========================================
// DOCUMENT PROCESSOR (Validation & Output Naming)
// ==========================================

/**
 * Validates the uploaded file and delegates layout-preserving translation
 * to Cloud Translation API v3.
 *
 * @param {string} base64Data - Base64-encoded input file.
 * @param {string} filename - Original filename.
 * @param {string} mimeType - Uploaded MIME type.
 * @param {string} [targetLang='pl'] - Target language code.
 * @param {string} [sourceLang='auto'] - Source language code or 'auto'.
 * @returns {Object} Result payload with translated base64 document and MIME type.
 */
function processDocument_(base64Data, filename, mimeType, targetLang, sourceLang) {
  const lang = validateLang_(targetLang || 'pl', SUPPORTED_TARGET_LANGS, 'target language');
  const srcLang = validateLang_(sourceLang || 'auto', SUPPORTED_SOURCE_LANGS, 'source language');

  if (srcLang !== 'auto' && srcLang === lang) {
    throw new Error('Source language and target language must be different.');
  }

  const resolvedMime = validateMimeType_(mimeType, filename);
  validateSize_(base64Data);

  const ext = SUPPORTED_FORMATS[resolvedMime];
  const translated = translateDocument_(base64Data, resolvedMime, lang, srcLang);
  const outputFilename = buildOutputFilename_(filename, lang, ext);

  return {
    status: 'success',
    filename: outputFilename,
    mimeType: translated.mimeType,
    fileBase64: translated.base64
  };
}
