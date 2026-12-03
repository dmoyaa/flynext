module.exports = {
  ...require('./jest.base.config.ts'),
  testMatch: ['<rootDir>/test/realtime/**/*.spec.ts'],
  globalSetup: '<rootDir>/test/helpers/global-setup.cjs',
};
