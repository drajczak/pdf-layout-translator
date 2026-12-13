// ==========================================
// MAIN APP ENTRY & FRONTEND CONTROLLER
// ==========================================

/**
 * Runs automatically when the bound Google Sheet is opened.
 * Adds a custom menu to launch the PDF Layout Translator modal.
 */
function onOpen() {
  try {
    const ui = SpreadsheetApp.getUi();
    ui.createMenu('🌐 PDF Layout Translator')
      .addItem('Open Translator Panel', 'openTranslatorPanel')
      .addToUi();
  } catch (e) {
    console.warn('onOpen() must be triggered by Google Sheets UI, not executed manually.');
  }
}

/**
 * Opens the glassmorphism translator UI as a modal dialog inside Google Sheets.
 */
function openTranslatorPanel() {
  const html = HtmlService.createHtmlOutputFromFile('ui')
    .setWidth(550)
    .setHeight(650);
  SpreadsheetApp.getUi().showModalDialog(html, 'PDF Layout Translator');
}

/**
 * Called from the frontend (ui.html) after a user selects a local file.
 *
 * @param {string} base64Data - Base64-encoded document payload.
 * @param {string} filename - Original filename.
 * @param {string} mimeType - Uploaded file MIME type.
 * @param {string} [targetLang='pl'] - ISO-639-1 target language code.
 * @param {string} [sourceLang='auto'] - Source language code or 'auto'.
 * @returns {Object} Translated document metadata and base64 payload.
 */
function processLocalFile(base64Data, filename, mimeType, targetLang, sourceLang) {
  try {
    return processDocument_(base64Data, filename, mimeType, targetLang || 'pl', sourceLang || 'auto');
  } catch (err) {
    console.error('processLocalFile error:', err);
    throw err;
  }
}
