/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  resolver: 'react-native-reanimated/jest/resolver',
  // A test that fills in the form takes over 5 s while the other suites and a build run beside it.
  testTimeout: 20_000,
};
