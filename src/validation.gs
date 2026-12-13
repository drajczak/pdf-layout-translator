// ==========================================
// SERVER-SIDE INPUT VALIDATION HELPERS
// ==========================================

/**
 * Validates and resolves the document MIME type from header or filename extension.
 *
 * @param {string} mimeType - Client-reported MIME type.
 * @param {string} filename - Original filename.
 * @returns {string} Resolved supported MIME type.
 */
function validateMimeType_(mimeType, filename) {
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

  throw new Error(
    `Unsupported format (${mimeType || filename || 'unknown'}). ` +
    'Supported formats: PDF, DOCX, PPTX, XLSX.'
  );
}

/**
 * Validates a language code against an allowed whitelist.
 *
 * @param {string} code - Language code to validate.
 * @param {string[]} allowedList - Allowed lowercase language codes.
 * @param {string} fieldName - Field label for error reporting.
 * @returns {string} Validated lowercase language code.
 */
function validateLang_(code, allowedList, fieldName) {
  const normalized = (code || '').trim().toLowerCase();
  if (!allowedList.includes(normalized)) {
    throw new Error(
      `Unsupported ${fieldName} "${code}". Allowed values: ${allowedList.join(', ')}.`
    );
  }
  return normalized;
}

/**
 * Validates decoded payload size against MAX_FILE_BYTES (20 MB).
 *
 * @param {string} base64Data - Base64-encoded document payload.
 * @returns {number} Decoded byte length.
 */
function validateSize_(base64Data) {
  if (!base64Data || typeof base64Data !== 'string') {
    throw new Error('Empty file payload.');
  }

  const trimmed = base64Data.trim();
  let padding = 0;
  if (trimmed.endsWith('==')) {
    padding = 2;
  } else if (trimmed.endsWith('=')) {
    padding = 1;
  }

  const decodedBytes = Math.floor((trimmed.length * 3) / 4) - padding;
  if (decodedBytes > MAX_FILE_BYTES) {
    const sizeMb = (decodedBytes / (1024 * 1024)).toFixed(2);
    throw new Error(
      `File is too large (${sizeMb} MB). Maximum allowed size is 20 MB.`
    );
  }
  return decodedBytes;
}

/**
 * Builds the translated output filename while handling edge cases
 * (no dot, leading dot, multiple dots, empty name).
 *
 * @param {string} filename - Original filename.
 * @param {string} lang - Target language code.
 * @param {string} ext - Output file extension without dot.
 * @returns {string} Output filename.
 */
function buildOutputFilename_(filename, lang, ext) {
  const safeName = (filename || '').trim();
  let baseName = 'document';

  if (safeName) {
    const lastDot = safeName.lastIndexOf('.');
    if (lastDot > 0) {
      baseName = safeName.substring(0, lastDot);
    } else if (lastDot === -1) {
      baseName = safeName;
    }
  }

  return `${baseName}_${lang.toUpperCase()}.${ext}`;
}
