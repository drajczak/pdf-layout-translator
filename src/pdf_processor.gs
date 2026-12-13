// ==========================================
// PDF PROCESSOR (Validation & Output Naming)
// ==========================================

/**
 * Validates the uploaded file and delegates layout-preserving translation
 * to Cloud Translation API v3.
 *
 * @param {string} base64Data - Base64-encoded input file.
 * @param {string} filename - Original filename.
 * @param {string} mimeType - Uploaded MIME type.
 * @param {string} [targetLang='pl'] - Target language code.
 * @returns {Object} Result payload with translated base64 PDF.
 */
function processAndReturnPdf(base64Data, filename, mimeType, targetLang) {
  const lang = (targetLang || 'pl').toLowerCase();
  const supportedMimeTypes = ['application/pdf', 'image/png', 'image/jpeg'];
  if (!supportedMimeTypes.includes(mimeType)) {
    throw new Error(`Unsupported format: ${mimeType}. Supported: PDF, PNG, JPEG.`);
  }

  const translatedBase64 = translatePdfDocument(base64Data, mimeType, lang);
  const baseName = filename.substring(0, filename.lastIndexOf('.')) || filename;
  const outputFilename = `${baseName}_${lang.toUpperCase()}.pdf`;

  return {
    status: 'success',
    filename: outputFilename,
    pdfBase64: translatedBase64
  };
}
