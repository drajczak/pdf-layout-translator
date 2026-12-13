// ==========================================
// DOCUMENT PROCESSOR (Validation & Output Naming)
// ==========================================

/**
 * Resolves a MIME type from the provided value or falls back to file extension.
 *
 * @param {string} mimeType - Client-reported MIME type.
 * @param {string} filename - Original filename.
 * @returns {string} Resolved supported MIME type.
 */
function resolveMimeType_(mimeType, filename) {
  const normalized = (mimeType || '').trim().toLowerCase();
  if (Object.prototype.hasOwnProperty.call(SUPPORTED_FORMATS, normalized)) {
    return normalized;
  }

  const name = (filename || '').trim().toLowerCase();
  const lastDot = name.lastIndexOf('.');
  if (lastDot !== -1) {
    const ext = name.substring(lastDot + 1);
    const matched = Object.keys(SUPPORTED_FORMATS).find(
      (key) => SUPPORTED_FORMATS[key] === ext
    );
    if (matched) {
      return matched;
    }
  }

  return '';
}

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
  const lang = (targetLang || 'pl').toLowerCase();
  const srcLang = (sourceLang || 'auto').toLowerCase();
  const resolvedMime = resolveMimeType_(mimeType, filename);
  if (!resolvedMime) {
    throw new Error(
      `Unsupported format: ${mimeType || filename}. Supported: PDF, DOCX, PPTX, XLSX.`
    );
  }

  const ext = SUPPORTED_FORMATS[resolvedMime];
  const translated = translateDocument_(base64Data, resolvedMime, lang, srcLang);
  const safeName = filename || 'document';
  const lastDot = safeName.lastIndexOf('.');
  const baseName = lastDot > 0 ? safeName.substring(0, lastDot) : safeName;
  const outputFilename = `${baseName}_${lang.toUpperCase()}.${ext}`;

  return {
    status: 'success',
    filename: outputFilename,
    mimeType: translated.mimeType,
    fileBase64: translated.base64
  };
}
