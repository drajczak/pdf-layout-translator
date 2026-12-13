// ==========================================
// CONFIGURATION & SUPPORTED FORMATS
// ==========================================

const SUPPORTED_FORMATS = {
  'application/pdf': 'pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'pptx',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx'
};

const SUPPORTED_TARGET_LANGS = ['pl', 'en', 'de', 'fr'];
const SUPPORTED_SOURCE_LANGS = ['auto', 'pl', 'en', 'de', 'fr'];
const MAX_FILE_BYTES = 20 * 1024 * 1024; // online translateDocument limit
