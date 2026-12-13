const { loadGasContext } = require('./load-gas');

describe('Validation helpers', () => {
  let gas;

  beforeEach(() => {
    gas = loadGasContext();
  });

  test('validateMimeType_ accepts supported MIME types and resolves extension fallback', () => {
    expect(gas.validateMimeType_('application/pdf', 'manual.pdf')).toBe('application/pdf');
    expect(gas.validateMimeType_('', 'manual.docx')).toBe(
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    );
    expect(gas.validateMimeType_('application/octet-stream', 'deck.pptx')).toBe(
      'application/vnd.openxmlformats-officedocument.presentationml.presentation'
    );
    expect(gas.validateMimeType_('', 'sheet.xlsx')).toBe(
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
  });

  test('validateMimeType_ rejects PNG and JPEG', () => {
    expect(() => gas.validateMimeType_('image/png', 'scan.png')).toThrow(/Unsupported format/i);
    expect(() => gas.validateMimeType_('image/jpeg', 'photo.jpg')).toThrow(/Unsupported format/i);
  });

  test('validateLang_ enforces whitelist and processDocument_ rejects source === target', () => {
    expect(gas.validateLang_('PL', ['pl', 'en'], 'target language')).toBe('pl');
    expect(() => gas.validateLang_('es', ['pl', 'en'], 'target language')).toThrow(/Unsupported target language/);

    expect(() =>
      gas.processDocument_('YQ==', 'manual.pdf', 'application/pdf', 'pl', 'pl')
    ).toThrow(/must be different/i);
  });

  test('validateSize_ allows exactly 20 MB and rejects 20 MB + 1 byte', () => {
    const maxBytes = 20 * 1024 * 1024;
    // 20 MB = 20,971,520 bytes (divisible by 3? 20971520 % 3 === 2, so 1 padding char '=')
    const groups20Mb = Math.ceil(maxBytes / 3);
    const exact20MbBase64 = 'A'.repeat(groups20Mb * 4 - 1) + '=';
    expect(gas.validateSize_(exact20MbBase64)).toBe(maxBytes);

    // 20 MB + 1 byte = 20,971,521 bytes (divisible by 3 -> 0 padding chars)
    const overByOneBytes = maxBytes + 1;
    const overBase64 = 'A'.repeat((overByOneBytes / 3) * 4);
    expect(() => gas.validateSize_(overBase64)).toThrow(/too large/i);
  });

  test('buildOutputFilename_ handles all edge cases', () => {
    expect(gas.buildOutputFilename_('manual.docx', 'pl', 'docx')).toBe('manual_PL.docx');
    expect(gas.buildOutputFilename_('manual', 'en', 'pdf')).toBe('manual_EN.pdf');
    expect(gas.buildOutputFilename_('.pdf', 'de', 'pdf')).toBe('document_DE.pdf');
    expect(gas.buildOutputFilename_('a.b.pdf', 'pl', 'pdf')).toBe('a.b_PL.pdf');
    expect(gas.buildOutputFilename_('', 'fr', 'pdf')).toBe('document_FR.pdf');
    expect(gas.buildOutputFilename_(null, 'pl', 'xlsx')).toBe('document_PL.xlsx');
  });
});
