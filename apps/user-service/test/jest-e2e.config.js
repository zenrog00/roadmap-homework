const preset = require('../../../jest-e2e.preset');

/** @type {import('jest').Config} */
module.exports = {
  ...preset,
  rootDir: '.',
  testRegex: '.e2e-spec.ts$',
  moduleNameMapper: {
    ...preset.moduleNameMapper,
    '^apps/user-service/src/(.*)$': '<rootDir>/../src/$1',
    '^file-type$': '<rootDir>/mocks/file-type.mock.ts',
  },
  transformIgnorePatterns: ['/node_modules/(?!uuid)'],
  globalSetup: '<rootDir>/utils/setup/global-setup.ts',
  globalTeardown: '<rootDir>/utils/setup/global-teardown.ts',
};
