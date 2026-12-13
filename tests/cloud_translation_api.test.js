const { loadGasContext } = require('./load-gas');

describe('Cloud Translation API v3 integration', () => {
  test('throws documented error when GCP_PROJECT_ID is missing', () => {
    const gas = loadGasContext({ properties: {} });
    expect(() => gas.translateDocument_('YQ==', 'application/pdf', 'pl', 'auto')).toThrow(
      /Missing Script Property: GCP_PROJECT_ID/
    );
  });

  test('builds payload with isTranslateNativePdfOnly only for PDF and omits sourceLanguageCode for auto', () => {
    const gasPdf = loadGasContext({
      properties: {
        GCP_PROJECT_ID: 'my-proj',
        TRANSLATION_LOCATION: 'us-central1',
        NATIVE_PDF_ONLY: 'false'
      }
    });
    gasPdf.translateDocument_('YQ==', 'application/pdf', 'pl', 'auto');

    const pdfCall = gasPdf.__spies.fetchCalls[0];
    expect(pdfCall.url).toBe(
      'https://translation.googleapis.com/v3/projects/my-proj/locations/us-central1:translateDocument'
    );
    const pdfPayload = JSON.parse(pdfCall.options.payload);
    expect(pdfPayload.isTranslateNativePdfOnly).toBe(false);
    expect(pdfPayload.sourceLanguageCode).toBeUndefined();

    const gasDocx = loadGasContext({
      properties: {
        GCP_PROJECT_ID: 'my-proj'
      }
    });
    gasDocx.translateDocument_(
      'YQ==',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'pl',
      'en'
    );
    const docxCall = gasDocx.__spies.fetchCalls[0];
    expect(docxCall.url).toBe(
      'https://translation.googleapis.com/v3/projects/my-proj/locations/global:translateDocument'
    );
    const docxPayload = JSON.parse(docxCall.options.payload);
    expect(docxPayload.isTranslateNativePdfOnly).toBeUndefined();
    expect(docxPayload.sourceLanguageCode).toBe('en');
  });

  test('retries 503 followed by 200 and succeeds', () => {
    const gas = loadGasContext({
      fetchResponses: [
        { code: 503, body: JSON.stringify({ error: { status: 'UNAVAILABLE', message: 'Try again' } }) },
        {
          code: 200,
          body: JSON.stringify({
            documentTranslation: {
              byteStreamOutputs: ['b2s='],
              mimeType: 'application/pdf'
            }
          })
        }
      ]
    });

    const result = gas.translateDocument_('YQ==', 'application/pdf', 'pl', 'auto');
    expect(result.base64).toBe('b2s=');
    expect(gas.__spies.fetchCalls).toHaveLength(2);
    expect(gas.__spies.sleepCalls).toEqual([1000]);
  });

  test('throws after three 429 responses', () => {
    const gas = loadGasContext({
      fetchResponses: [
        { code: 429, body: JSON.stringify({ error: { status: 'RESOURCE_EXHAUSTED', message: 'Quota' } }) },
        { code: 429, body: JSON.stringify({ error: { status: 'RESOURCE_EXHAUSTED', message: 'Quota' } }) },
        { code: 429, body: JSON.stringify({ error: { status: 'RESOURCE_EXHAUSTED', message: 'Quota' } }) }
      ]
    });

    expect(() => gas.translateDocument_('YQ==', 'application/pdf', 'pl', 'auto')).toThrow(/HTTP 429/);
    expect(gas.__spies.fetchCalls).toHaveLength(3);
    expect(gas.__spies.sleepCalls).toEqual([1000, 2000]);
  });

  test('does not retry HTTP 400 errors', () => {
    const gas = loadGasContext({
      fetchResponses: [
        { code: 400, body: JSON.stringify({ error: { status: 'INVALID_ARGUMENT', message: 'Bad PDF' } }) }
      ]
    });

    expect(() => gas.translateDocument_('YQ==', 'application/pdf', 'pl', 'auto')).toThrow(/HTTP 400/);
    expect(gas.__spies.fetchCalls).toHaveLength(1);
    expect(gas.__spies.sleepCalls).toEqual([]);
  });
});
