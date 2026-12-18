/** Unit tests — pure domain logic and services with stubbed repositories. No database. */
module.exports = {
  moduleFileExtensions: ['js', 'json', 'ts'],
  rootDir: '.',
  testRegex: 'tests/unit/.*\\.spec\\.ts$',
  transform: { '^.+\\.(t|j)s$': 'ts-jest' },
  collectCoverageFrom: ['src/domain/**/*.(t|j)s', 'src/leads/**/*.(t|j)s'],
  coverageDirectory: './coverage',
  testEnvironment: 'node',
};
