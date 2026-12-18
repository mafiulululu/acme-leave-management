/**
 * Integration tests — the real HTTP surface against a real PostgreSQL.
 * Requires DATABASE_URL to point at a database the tests may create/drop rows in.
 */
module.exports = {
  moduleFileExtensions: ['js', 'json', 'ts'],
  rootDir: '.',
  testRegex: 'tests/integration/.*\\.spec\\.ts$',
  transform: { '^.+\\.(t|j)s$': 'ts-jest' },
  testEnvironment: 'node',
  testTimeout: 30000,
};
