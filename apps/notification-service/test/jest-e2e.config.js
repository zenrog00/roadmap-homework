const preset = require('../../../jest-e2e.preset');

/** @type {import('jest').Config} */
module.exports = {
  ...preset,
  rootDir: '.',
  testRegex: '.e2e-spec.ts$',
};
