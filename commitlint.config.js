module.exports = {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'scope-enum': [
      2,
      'always',
      ['auth', 'api', 'web', 'mobile-ios', 'mobile-android', 'shared', 'infra', 'ci', 'deps'],
    ],
  },
};
