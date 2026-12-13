const fs = require('fs');
const path = require('path');
const vm = require('vm');

/**
 * Loads Google Apps Script source files into an isolated VM context
 * with configurable mock globals for unit testing.
 *
 * @param {Object} [overrides] - Optional mock overrides.
 * @returns {Object} VM context exposing GAS functions and mock spies.
 */
function loadGasContext(overrides = {}) {
  const props = overrides.properties || {
    GCP_PROJECT_ID: 'demo-gcp-project'
  };

  const sleepCalls = [];
  const fetchCalls = [];
  const fetchResponses = overrides.fetchResponses || [
    {
      code: 200,
      body: JSON.stringify({
        documentTranslation: {
          byteStreamOutputs: ['dHJhbnNsYXRlZA=='],
          mimeType: 'application/pdf'
        }
      })
    }
  ];

  let fetchIndex = 0;

  const sandbox = {
    console: {
      log: jest.fn(),
      warn: jest.fn(),
      error: jest.fn()
    },
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: (key) => (Object.prototype.hasOwnProperty.call(props, key) ? props[key] : null)
      })
    },
    ScriptApp: {
      getOAuthToken: () => overrides.oauthToken || 'mock-oauth-token'
    },
    Utilities: {
      sleep: (ms) => {
        sleepCalls.push(ms);
      }
    },
    UrlFetchApp: {
      fetch: (url, options) => {
        fetchCalls.push({ url, options });
        const next = fetchResponses[Math.min(fetchIndex, fetchResponses.length - 1)];
        fetchIndex += 1;
        return {
          getResponseCode: () => next.code,
          getContentText: () => next.body
        };
      }
    },
    __spies: {
      sleepCalls,
      fetchCalls
    }
  };

  const context = vm.createContext(sandbox);
  const files = [
    'src/config.gs',
    'src/validation.gs',
    'src/pdf_processor.gs',
    'src/cloud_translation_api.gs'
  ];

  for (const relPath of files) {
    const absPath = path.resolve(__dirname, '..', relPath);
    const code = fs.readFileSync(absPath, 'utf8');
    vm.runInContext(code, context, { filename: relPath });
  }

  return context;
}

module.exports = { loadGasContext };
