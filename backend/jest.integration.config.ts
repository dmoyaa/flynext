module.exports = {
  ...require('./jest.base.config.ts'),
  testMatch: ['<rootDir>/test/integration/**/*.spec.ts'],
  globalSetup: '<rootDir>/test/helpers/global-setup.cjs',
};
