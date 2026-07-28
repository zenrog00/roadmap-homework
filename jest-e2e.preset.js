const path = require('path');
const tsconfigPathsMapper = require('./jest.paths');

module.exports = {
  moduleFileExtensions: ['js', 'json', 'ts'],
  testEnvironment: 'node',
  transform: {
    '^.+\\.(t|j)s$': [
      'ts-jest',
      {
        tsconfig: path.join(__dirname, 'tsconfig.json'),
      },
    ],
  },
  moduleNameMapper: tsconfigPathsMapper,
};
