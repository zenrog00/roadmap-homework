const path = require('path');
const { pathsToModuleNameMapper } = require('ts-jest');
const { compilerOptions } = require('./tsconfig.json');

/** Maps tsconfig `paths` for Jest; prefix is repo root so it works from any app test folder. */
module.exports = pathsToModuleNameMapper(compilerOptions.paths ?? {}, {
  prefix: `${path.join(__dirname)}/`,
});
