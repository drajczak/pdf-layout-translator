module.exports = [
  {
    files: ['src/**/*.gs'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'script',
      globals: {
        SpreadsheetApp: 'readonly',
        HtmlService: 'readonly',
        PropertiesService: 'readonly',
        ScriptApp: 'readonly',
        UrlFetchApp: 'readonly',
        Utilities: 'readonly',
        console: 'readonly',
        SUPPORTED_FORMATS: 'writable',
        SUPPORTED_TARGET_LANGS: 'writable',
        SUPPORTED_SOURCE_LANGS: 'writable',
        MAX_FILE_BYTES: 'writable',
        validateMimeType_: 'writable',
        validateLang_: 'writable',
        validateSize_: 'writable',
        buildOutputFilename_: 'writable',
        processDocument_: 'writable',
        translateDocument_: 'writable'
      }
    },
    rules: {
      'no-undef': 'error',
      'no-unused-vars': 'off',
      'no-var': 'error',
      'prefer-const': 'error',
      eqeqeq: ['error', 'always']
    }
  },
  {
    files: ['tests/**/*.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'commonjs',
      globals: {
        require: 'readonly',
        module: 'readonly',
        __dirname: 'readonly',
        process: 'readonly',
        describe: 'readonly',
        test: 'readonly',
        expect: 'readonly',
        beforeEach: 'readonly',
        jest: 'readonly',
        console: 'readonly'
      }
    },
    rules: {
      'no-undef': 'error',
      'no-unused-vars': 'error',
      'no-var': 'error',
      'prefer-const': 'error',
      eqeqeq: ['error', 'always']
    }
  }
];
